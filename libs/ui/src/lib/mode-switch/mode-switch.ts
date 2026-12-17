import { Component, input, output } from '@angular/core';
import { AssignmentMode } from '@livedesk/models';

const MODE_OPTIONS: readonly { value: AssignmentMode; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'manual', label: 'Manual' },
];

@Component({
  selector: 'ld-mode-switch',
  templateUrl: './mode-switch.html',
  styleUrl: './mode-switch.scss',
})
export class ModeSwitch {
  readonly mode = input.required<AssignmentMode>();
  readonly disabled = input(false);
  readonly modeChange = output<AssignmentMode>();

  protected readonly options = MODE_OPTIONS;

  protected choose(value: AssignmentMode): void {
    if (value !== this.mode()) {
      this.modeChange.emit(value);
    }
  }
}
