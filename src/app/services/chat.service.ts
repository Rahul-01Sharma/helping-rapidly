import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import * as signalR from '@microsoft/signalr';
import { environment } from '../../environments/environment';
import { BehaviorSubject, Observable, lastValueFrom, Subject } from 'rxjs';
import { tap } from 'rxjs/operators';

export interface ChatUserDto {
  userId: string;
  name: string;
  profilePictureUrl?: string;
  lastMessage?: string;
  lastMessageTime?: Date;
  unreadCount: number;
  isOnline?: boolean;
}

export interface ChatMessageDto {
  id: string;
  senderId: string;
  receiverId: string;
  message: string;
  isRead: boolean;
  createdOn: Date;
}

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private hubConnection: signalR.HubConnection | undefined;
  private messageReceivedSource = new BehaviorSubject<ChatMessageDto | null>(null);
  public messageReceived$ = this.messageReceivedSource.asObservable();
  private notificationReceivedSource = new Subject<any>();
  public notificationReceived$ = this.notificationReceivedSource.asObservable();
  
  private chatReadSource = new Subject<string>();
  public chatRead$ = this.chatReadSource.asObservable();
  
  private apiUrl = `${environment.apiUrl}/Chat`;

  constructor(private http: HttpClient) {}

  startConnection() {
    if (this.hubConnection?.state === signalR.HubConnectionState.Connected) {
      return;
    }

    const token = localStorage.getItem('rh_auth_token'); // key defined in AppConstants.TOKEN_KEY
    const rootUrl = environment.apiUrl.replace(/\/api$/, '');
    this.hubConnection = new signalR.HubConnectionBuilder()
      .withUrl(`${rootUrl}/hubs/chat`, {
        accessTokenFactory: () => token || ''
      })
      .withAutomaticReconnect()
      .build();

    this.hubConnection
      .start()
      .then(() => console.log('Chat SignalR Connection started'))
      .catch((err: any) => console.log('Error while starting connection: ' + err));
      
    this.hubConnection.on('ReceiveMessage', (data: ChatMessageDto) => {
      this.messageReceivedSource.next(data);
    });
  }

  stopConnection() {
    if (this.hubConnection) {
      this.hubConnection.stop();
    }
  }

  isSignalRConnected(): boolean {
    return this.hubConnection?.state === signalR.HubConnectionState.Connected;
  }

  getChatUsers(searchTerm?: string): Observable<ChatUserDto[]> {
    return this.http.get<ChatUserDto[]>(`${this.apiUrl}/users`, {
      params: searchTerm ? { searchTerm } : {}
    });
  }

  getChatHistory(userId: string): Observable<ChatMessageDto[]> {
    return this.http.get<ChatMessageDto[]>(`${this.apiUrl}/history/${userId}`).pipe(
      tap(() => this.chatReadSource.next(userId))
    );
  }

  sendMessageHttp(receiverId: string, message: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/send`, { ReceiverId: receiverId, Message: message });
  }

  async sendMessageSignalR(receiverId: string, message: string): Promise<void> {
    if (this.hubConnection?.state === signalR.HubConnectionState.Connected) {
      await this.hubConnection.invoke('SendMessage', receiverId, message);
    } else {
      console.warn('SignalR not connected, using HTTP fallback');
      // Fallback to HTTP if SignalR is not connected
      await lastValueFrom(this.sendMessageHttp(receiverId, message));
      // HTTP fallback does not trigger ReceiveMessage via SignalR,
      // so the optimistic message in the component handles UI update
    }
  }
}

