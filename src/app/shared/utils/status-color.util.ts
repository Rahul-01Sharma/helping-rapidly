import { StatusType } from '../components/status-badge/status-badge';

export interface SemanticStatus {
  text: string;
  type: StatusType;
}

export class StatusColorUtil {
  /**
   * Maps an arbitrary status string or number to a semantic badge configuration.
   * Centralizes the color logic for the entire Admin Panel.
   */
  static getBadge(status: string | number | null | undefined, explicitText?: string): SemanticStatus {
    if (status == null || status === '') {
      return { text: 'N/A', type: 'neutral' };
    }

    const strStatus = String(status).trim().toLowerCase();
    const textToDisplay = explicitText || this.formatText(status);
    const matchStr = textToDisplay.trim().toLowerCase();

    // SUCCESS -> GREEN
    if (
      matchStr === 'active' ||
      matchStr === 'completed' ||
      matchStr.includes('completed') ||
      matchStr === 'approved' ||
      matchStr === 'verified' ||
      matchStr === 'success' ||
      matchStr === 'paid' ||
      matchStr === 'resolved' ||
      matchStr === 'available' ||
      matchStr === 'live' ||
      matchStr === 'enabled' ||
      matchStr === 'auto matched' ||
      matchStr === 'accepted'
    ) {
      return { text: textToDisplay, type: 'success' };
    }

    // WARNING -> AMBER
    if (
      matchStr.includes('pending') ||
      matchStr === 'open' ||
      matchStr === 'initiated' ||
      matchStr === 'outstanding' ||
      matchStr === 'renewal due' ||
      matchStr === 'on leave' ||
      matchStr === 'partially refunded' ||
      matchStr === 'awaiting' ||
      matchStr === 'waiting' ||
      matchStr === 'processing' ||
      matchStr === 'on hold' ||
      matchStr === 'scheduled' ||
      matchStr === 'draft review'
    ) {
      return { text: textToDisplay, type: 'warning' };
    }

    // INFO -> BLUE
    if (
      matchStr === 'assigned' ||
      matchStr === 'in progress' ||
      matchStr === 'in_progress' ||
      matchStr === 'dispatched' ||
      matchStr === 'worker accepted' ||
      matchStr === 'customer confirmed' ||
      matchStr === 'under review' ||
      matchStr === 'under investigation' ||
      matchStr === 'sent' ||
      matchStr === 'manual' ||
      matchStr === 'confirmed' ||
      matchStr === 'on the way' ||
      matchStr === 'arrived'
    ) {
      return { text: textToDisplay, type: 'info' };
    }

    // DANGER -> RED
    if (
      matchStr === 'rejected' ||
      matchStr === 'cancelled' ||
      matchStr === 'failed' ||
      matchStr === 'fail' ||
      matchStr === 'declined' ||
      matchStr === 'suspended' ||
      matchStr === 'blocked' ||
      matchStr === 'deactivated' ||
      matchStr === 'expired' ||
      matchStr === 'error' ||
      matchStr === 'flagged' ||
      matchStr === 'escalated' ||
      matchStr === 'terminated' ||
      matchStr === 'refunded'
    ) {
      return { text: textToDisplay, type: 'danger' };
    }

    // NEUTRAL -> GRAY
    if (
      matchStr === 'draft' ||
      matchStr === 'inactive' ||
      matchStr === 'closed' ||
      matchStr === 'disabled' ||
      matchStr === 'unknown' ||
      matchStr === 'not started' ||
      matchStr === 'not available' ||
      matchStr === 'archived'
    ) {
      return { text: textToDisplay, type: 'neutral' };
    }

    // Fallback if not matched
    return { text: textToDisplay, type: 'neutral' };
  }

  private static formatText(val: string | number): string {
    if (typeof val === 'number') {
      const numericMap: Record<number, string> = {
        0: 'Pending',
        1: 'Active',
        2: 'Assigned',
        3: 'Accepted',
        4: 'In Progress',
        5: 'Completed',
        6: 'Pending Approval',
        7: 'Cancelled',
        8: 'Rejected',
        9: 'Failed',
      };
      return numericMap[val] || `Status ${val}`;
    }
    
    // API enums arrive as PascalCase names (JsonStringEnumConverter): "UnderInvestigation" -> "Under Investigation".
    return val
      .toString()
      .replace(/_/g, ' ')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/\b\w/g, (char) => char.toUpperCase());
  }
}
