import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-review-details-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
  templateUrl: './review-details-dialog.html',
  styleUrls: ['./review-details-dialog.scss']
})
export class ReviewDetailsDialog {
  constructor(
    public dialogRef: MatDialogRef<ReviewDetailsDialog>,
    @Inject(MAT_DIALOG_DATA) public data: { review: any, type: 'booking' | 'service' }
  ) {}

  close(): void {
    this.dialogRef.close();
  }

  getStars(rating: number): string {
    return '⭐'.repeat(rating || 0);
  }
}
