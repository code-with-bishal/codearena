export function getVerdictBadgeClass(verdict: string | undefined): string {
  switch (verdict) {
    case 'Accepted':
      return 'bg-tone-success-subtle text-tone-success border-tone-success-border';
    case 'Wrong Answer':
      return 'bg-tone-danger-subtle text-tone-danger border-tone-danger-border';
    case 'Time Limit Exceeded':
      return 'bg-tone-warning-subtle text-tone-warning border-tone-warning-border';
    case 'Compilation Error':
    case 'Runtime Error':
      return 'bg-tone-danger-subtle text-tone-danger border-tone-danger-border';
    case 'Pending':
      return 'bg-tone-info-subtle text-tone-info border-tone-info-border';
    default:
      return 'bg-surface-3 text-ink-secondary border-border-strong';
  }
}

export function getDifficultyBadgeClass(difficulty: string | undefined): string {
  switch (difficulty) {
    case 'Easy':
      return 'bg-tone-success-subtle text-tone-success border-tone-success-border';
    case 'Medium':
      return 'bg-tone-warning-subtle text-tone-warning border-tone-warning-border';
    case 'Hard':
      return 'bg-tone-danger-subtle text-tone-danger border-tone-danger-border';
    default:
      return 'bg-surface-3 text-ink-secondary border-border-strong';
  }
}
