import { Component, OnInit, signal, inject, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatCardModule } from '@angular/material/card';
import { APP_CONFIG } from '../../../../core/config/app.config';
import { API_ENDPOINTS } from '../../../../core/api/api-endpoints';

@Component({
  selector: 'app-worker-training',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatButtonModule, MatIconModule,
    MatProgressSpinnerModule, MatRadioModule, MatCardModule
  ],
  templateUrl: './worker-training.html',
  styleUrl: './worker-training.scss'
})
export class WorkerTraining implements OnInit {
  private http = inject(HttpClient);
  private config = inject(APP_CONFIG);
  private router = inject(Router);

  @ViewChild('videoPlayer') videoPlayer!: ElementRef<HTMLVideoElement>;

  workerId = signal<string | null>(null);
  isLoading = signal(false);
  videos = signal<any[]>([]);
  selectedVideo = signal<any>(null);

  // Playback tracking
  maxTimePlayed = 0;
  lastReportedPercentage = 0;

  // Quiz state
  showQuiz = signal(false);
  quizQuestions = signal<any[]>([]);
  selectedAnswers: Record<string, number> = {};
  quizResult = signal<any>(null);

  ngOnInit(): void {
    const savedId = localStorage.getItem('onboarding_worker_id');
    // For admin review/testing, fallback to a query parameter or static uuid if none in storage
    this.workerId.set(savedId || '00000000-0000-0000-0000-000000000000');
    this.loadVideos();
  }

  loadVideos(): void {
    if (!this.workerId()) return;
    this.isLoading.set(true);
    this.http.get<any>(`${this.config.apiBaseUrl}${API_ENDPOINTS.TRAINING.VIDEOS(this.workerId()!)}`)
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          if (res.succeeded) {
            this.videos.set(res.data || []);
            // Auto-select first video if none selected
            if (this.videos().length > 0 && !this.selectedVideo()) {
              this.selectVideo(this.videos()[0]);
            }
          }
        },
        error: () => {
          this.isLoading.set(false);
        }
      });
  }

  selectVideo(video: any): void {
    this.selectedVideo.set(video);
    this.maxTimePlayed = 0;
    this.lastReportedPercentage = 0;
    this.showQuiz.set(false);
    this.quizResult.set(null);
    this.selectedAnswers = {};
  }

  // Handle Video Player Events
  onTimeUpdate(): void {
    const player = this.videoPlayer.nativeElement;
    const currentTime = player.currentTime;
    
    // Prevent skipping forward (scrubbing restriction)
    if (currentTime > this.maxTimePlayed + 2) {
      player.currentTime = this.maxTimePlayed;
      alert("You cannot skip or fast-forward the training video.");
    } else {
      this.maxTimePlayed = Math.max(this.maxTimePlayed, currentTime);
    }

    // Report watch progress at every 10% interval
    const duration = player.duration;
    if (duration > 0) {
      const percentage = Math.round((currentTime / duration) * 100);
      if (percentage >= this.lastReportedPercentage + 10 && percentage <= 100) {
        this.lastReportedPercentage = percentage;
        this.reportProgress(percentage);
      }
    }
  }

  onVideoEnded(): void {
    // Force report 100% completion
    this.reportProgress(100);
  }

  reportProgress(percentage: number): void {
    if (!this.workerId() || !this.selectedVideo()) return;

    const payload = {
      workerId: this.workerId(),
      trainingVideoId: this.selectedVideo().id,
      watchPercentage: percentage
    };

    this.http.post<any>(`${this.config.apiBaseUrl}${API_ENDPOINTS.TRAINING.PROGRESS}`, payload)
      .subscribe({
        next: (res) => {
          if (res.succeeded) {
            // Update local video watch status if video was just completed
            if (percentage >= 90) {
              this.selectedVideo().isWatched = true;
              this.selectedVideo().watchPercentage = percentage;
            }
          }
        }
      });
  }

  // Quiz Handling
  startQuiz(): void {
    this.quizQuestions.set(this.selectedVideo().quizzes || []);
    this.selectedAnswers = {};
    this.quizResult.set(null);
    this.showQuiz.set(true);
  }

  submitQuiz(): void {
    const questions = this.quizQuestions();
    const answersList: number[] = [];

    for (let i = 0; i < questions.length; i++) {
      const questionId = questions[i].id;
      const answer = this.selectedAnswers[questionId];
      if (answer === undefined) {
        alert('Please answer all 10 questions before submitting.');
        return;
      }
      answersList.push(answer);
    }

    this.isLoading.set(true);
    const payload = {
      workerId: this.workerId(),
      trainingVideoId: this.selectedVideo().id,
      selectedAnswers: answersList
    };

    this.http.post<any>(`${this.config.apiBaseUrl}${API_ENDPOINTS.TRAINING.SUBMIT_QUIZ}`, payload)
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          if (res.succeeded) {
            this.quizResult.set(res.data);
            if (res.data.isPassed) {
              this.selectedVideo().isQuizPassed = true;
              // Reload list to update check marks and status
              this.loadVideos();
            }
          } else {
            alert(res.messages?.join(', ') || 'Failed to submit quiz.');
          }
        },
        error: () => {
          this.isLoading.set(false);
          alert('Error submitting quiz answers.');
        }
      });
  }

  closeQuiz(): void {
    this.showQuiz.set(false);
    this.quizResult.set(null);
  }
}
