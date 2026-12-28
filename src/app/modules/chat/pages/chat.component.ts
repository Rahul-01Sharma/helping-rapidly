import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { ChatService, ChatUserDto, ChatMessageDto } from '../../../services/chat.service';
import { Subject, interval } from 'rxjs';
import { takeUntil, switchMap } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { MultiselectTools } from '../../../shared/components/multiselect-tools';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [
    MultiselectTools,
    CommonModule, 
    FormsModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatIconModule,
    MatButtonModule
  ],
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css']
})
export class ChatComponent implements OnInit, OnDestroy {
  users: ChatUserDto[] = [];
  messages: ChatMessageDto[] = [];
  selectedUserId: string | null = null;
  selectedUserName: string = '';
  newMessage: string = '';
  searchTerm: string = '';
  currentUserId: string = '';
  
  // Dropdown list variables
  employees: any[] = [];
  selectedEmployeeId: string = '';

  // Loading states
  isLoadingUsers: boolean = true;
  isLoadingMessages: boolean = false;

  get selectedUserIsOnline(): boolean {
    if (!this.selectedUserId) return false;
    const user = this.users.find(u => u.userId?.toLowerCase() === this.selectedUserId?.toLowerCase());
    return user?.isOnline ?? false;
  }

  private destroy$ = new Subject<void>();
  private cdr = inject(ChangeDetectorRef);
  private pollInterval: any = null;

  constructor(
    private chatService: ChatService,
    private authService: AuthService,
    private route: ActivatedRoute
  ) {
    this.currentUserId = this.authService.getCurrentUserId() || '';
  }

  ngOnInit() {
    this.chatService.startConnection();
    this.loadEmployeesForDropdown();
    this.startMessagePolling();
    
    this.route.queryParams
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        const userId = params['userId'];
        this.isLoadingUsers = true;
        this.chatService.getChatUsers(this.searchTerm).subscribe({
          next: (res: ChatUserDto[]) => {
            setTimeout(() => {
              this.users = res;
              this.isLoadingUsers = false;
              if (userId) {
                const targetUser = this.users.find(u => u.userId?.toLowerCase() === userId.toLowerCase());
                if (targetUser) {
                  this.selectUser(targetUser);
                } else {
                  // Try fetching ALL chat users (no search filter) to find the target
                  this.chatService.getChatUsers().subscribe({
                    next: (allUsers: ChatUserDto[]) => {
                      const found = allUsers.find(u => u.userId?.toLowerCase() === userId.toLowerCase());
                      if (found) {
                        const exists = this.users.find(u => u.userId === found.userId);
                        if (!exists) {
                          this.users = [found, ...this.users];
                        }
                        this.selectUser(found);
                        this.cdr.detectChanges();
                      }
                    },
                    error: () => {}
                  });
                }
              }
              this.cdr.detectChanges();
            }, 0);
          },
          error: (err: any) => {
            console.error('Failed to load chat users:', err);
            this.isLoadingUsers = false;
            this.cdr.detectChanges();
          }
        });
      });

    this.chatService.messageReceived$
      .pipe(takeUntil(this.destroy$))
      .subscribe((msg: ChatMessageDto | null) => {
        if (msg) {
          const senderIdLower = (msg.senderId || '').toString().toLowerCase();
          const receiverIdLower = (msg.receiverId || '').toString().toLowerCase();
          const selectedUserIdLower = (this.selectedUserId || '').toLowerCase();
          const currentUserIdLower = (this.currentUserId || '').toLowerCase();

          // If message belongs to the current open chat, push it
          if (
            (senderIdLower === selectedUserIdLower && receiverIdLower === currentUserIdLower) ||
            (senderIdLower === currentUserIdLower && receiverIdLower === selectedUserIdLower)
          ) {
            // Avoid duplicate if we already added optimistically
            const isDuplicate = this.messages.some(
              m => (m as any)._optimistic &&
                   (m as any)._optimistic === msg.message &&
                   senderIdLower === currentUserIdLower
            );
            if (!isDuplicate) {
              this.messages.push(msg);
            } else {
              // Replace optimistic message with the confirmed one
              const idx = this.messages.findIndex(
                m => (m as any)._optimistic === msg.message && senderIdLower === currentUserIdLower
              );
              if (idx !== -1) this.messages[idx] = msg;
            }
            this.scrollToBottom();
            this.cdr.detectChanges();
          } else {
            // Update unread count for other users
            this.loadUsers();
          }
        }
      });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
    this.stopMessagePolling();
    this.chatService.stopConnection();
  }

  // Load employees for the dropdown — uses getChatUsers which is accessible to ALL staff roles
  loadEmployeesForDropdown() {
    this.chatService.getChatUsers().subscribe({
      next: (res: ChatUserDto[]) => {
        // Filter out current user
        this.employees = res.filter(u => u.userId?.toLowerCase() !== this.currentUserId?.toLowerCase());
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Failed to load employee dropdown:', err)
    });
  }

  loadUsers() {
    this.isLoadingUsers = true;
    this.chatService.getChatUsers(this.searchTerm).subscribe({
      next: (res: ChatUserDto[]) => {
        this.users = res;
        this.isLoadingUsers = false;
      },
      error: (err: any) => {
        console.error('Failed to load chat users:', err);
        this.isLoadingUsers = false;
      }
    });
  }

  onSearch() {
    this.loadUsers();
  }

  // Poll for new messages every 5s when SignalR is not connected
  startMessagePolling() {
    this.pollInterval = setInterval(() => {
      const isSignalRConnected = this.chatService.isSignalRConnected();
      if (!isSignalRConnected && this.selectedUserId) {
        // Silently refresh message history
        this.chatService.getChatHistory(this.selectedUserId).subscribe({
          next: (res: ChatMessageDto[]) => {
            const dbCount = res.length;
            const optimisticCount = this.messages.filter(m => (m as any)._optimistic).length;
            const nonOptimisticCount = this.messages.length - optimisticCount;
            
            if (dbCount > nonOptimisticCount) {
              this.messages = res;
              this.scrollToBottom();
              this.cdr.detectChanges();
            }
          },
          error: () => {} // silent fail
        });
      }
      // Also refresh user list for unread badges
      if (!isSignalRConnected) {
        this.chatService.getChatUsers(this.searchTerm).subscribe({
          next: (res: ChatUserDto[]) => {
            // Update unread counts without resetting the whole list
            res.forEach(updatedUser => {
              const existing = this.users.find(u => u.userId === updatedUser.userId);
              if (existing && existing.userId !== this.selectedUserId) {
                existing.unreadCount = updatedUser.unreadCount;
                existing.lastMessage = updatedUser.lastMessage;
              }
            });
            this.cdr.detectChanges();
          },
          error: () => {} // silent fail
        });
      }
    }, 5000);
  }

  stopMessagePolling() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
  }

  selectUser(user: ChatUserDto) {
    this.selectedUserId = user.userId;
    this.selectedUserName = user.name;
    user.unreadCount = 0; // Optimistic clear
    this.isLoadingMessages = true;
    this.messages = [];
    this.cdr.detectChanges();

    this.chatService.getChatHistory(user.userId).subscribe({
      next: (res: ChatMessageDto[]) => {
        this.messages = res;
        this.isLoadingMessages = false;
        this.cdr.detectChanges();
        this.scrollToBottom();
      },
      error: (err: any) => {
        console.error('Failed to load chat history:', err);
        this.isLoadingMessages = false;
        this.messages = [];
        this.cdr.detectChanges();
      }
    });
  }

  onEmployeeSelect(employeeId: string): void {
    if (!employeeId) return;

    // employees[] is now ChatUserDto[] from getChatUsers
    const employee = this.employees.find((e: ChatUserDto) => e.userId === employeeId);
    if (!employee) return;

    // Check if already in sidebar list
    let chatUser = this.users.find(u => u.userId === employeeId);
    if (!chatUser) {
      chatUser = {
        userId: employee.userId,
        name: employee.name,
        profilePictureUrl: employee.profilePictureUrl,
        unreadCount: 0,
        lastMessage: employee.lastMessage || 'No messages yet'
      };
      this.users = [chatUser, ...this.users];
    }

    this.selectUser(chatUser);
    this.selectedEmployeeId = ''; // Reset dropdown
  }

  sendMessage() {
    if (!this.newMessage.trim() || !this.selectedUserId) return;
    
    const text = this.newMessage.trim();
    this.newMessage = '';

    // Optimistically add the message to the UI immediately
    const optimisticMsg: any = {
      id: 'temp-' + Date.now(),
      senderId: this.currentUserId,
      receiverId: this.selectedUserId,
      message: text,
      isRead: false,
      createdOn: new Date(),
      _optimistic: text  // marker for dedup
    };
    this.messages.push(optimisticMsg);
    this.scrollToBottom();
    this.cdr.detectChanges();

    this.chatService.sendMessageSignalR(this.selectedUserId, text)
      .catch((err: any) => {
        console.error('Failed to send message via SignalR, trying HTTP fallback:', err);
        // HTTP fallback
        this.chatService.sendMessageHttp(this.selectedUserId!, text).subscribe({
          next: () => console.log('Message sent via HTTP fallback'),
          error: (httpErr: any) => {
            console.error('HTTP fallback also failed:', httpErr);
            // Remove the optimistic message on complete failure
            this.messages = this.messages.filter(m => (m as any).id !== optimisticMsg.id);
            this.cdr.detectChanges();
          }
        });
      });
  }

  scrollToBottom() {
    setTimeout(() => {
      const container = document.getElementById('chat-messages');
      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    }, 100);
  }
}
