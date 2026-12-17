import { Component, computed, input, output } from '@angular/core';
import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { Operator } from '@livedesk/models';

@Component({
  selector: 'ld-assign-menu',
  imports: [CdkMenu, CdkMenuItem, CdkMenuTrigger],
  templateUrl: './assign-menu.html',
  styleUrl: './assign-menu.scss',
})
export class AssignMenu {
  readonly operators = input.required<readonly Operator[]>();
  readonly disabled = input(false);
  // Emits the id of the chosen operator
  readonly assign = output<string>();

  protected readonly available = computed(() =>
    this.operators().filter((operator) => operator.status === 'online'),
  );
}
