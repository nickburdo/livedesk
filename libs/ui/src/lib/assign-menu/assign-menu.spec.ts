import { TestBed } from '@angular/core/testing';
import { Operator } from '@livedesk/models';
import { makeOperator } from '@livedesk/models/testing';
import { AssignMenu } from './assign-menu';

describe('AssignMenu', () => {
  const ANN = makeOperator({ id: 'op-1', name: 'Ann', status: 'online' });
  const BOB = makeOperator({ id: 'op-2', name: 'Bob', status: 'busy' });
  const CID = makeOperator({ id: 'op-3', name: 'Cid', status: 'break' });
  const DAN = makeOperator({ id: 'op-4', name: 'Dan', status: 'offline' });

  async function prepare(operators: Operator[], disabled = false) {
    const fixture = TestBed.createComponent(AssignMenu);
    fixture.componentRef.setInput('operators', operators);
    fixture.componentRef.setInput('disabled', disabled);
    await fixture.whenStable();
    const emitted: string[] = [];
    fixture.componentInstance.assign.subscribe((id) => emitted.push(id));
    const trigger = (fixture.nativeElement as HTMLElement).querySelector(
      'button',
    );
    if (!trigger) throw new Error('No Assign button');
    const openMenu = async () => {
      trigger.click();
      await fixture.whenStable();
    };
    const menuItems = () => [
      ...document.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    ];

    return { fixture, emitted, trigger, openMenu, menuItems };
  }

  it('lists only online operators', async () => {
    const { openMenu, menuItems } = await prepare([ANN, BOB, CID, DAN]);
    await openMenu();

    expect(menuItems().map((item) => item.textContent?.trim())).toEqual([
      'Ann',
    ]);
  });

  it('choosing an operator emits its id', async () => {
    const { openMenu, menuItems, emitted } = await prepare([ANN, BOB]);
    await openMenu();
    menuItems()[0].click();

    expect(emitted).toEqual(['op-1']);
  });

  it('without free operators the menu says so', async () => {
    const { openMenu, menuItems } = await prepare([BOB, CID]);
    await openMenu();

    expect(menuItems()).toHaveLength(0);
    expect(document.body.textContent).toContain('No free operators');
  });

  it("a disabled menu can't be opened", async () => {
    const { trigger } = await prepare([ANN], true);

    expect(trigger.disabled).toBe(true);
  });

  it('an open menu turns off when the connection drops', async () => {
    const { fixture, openMenu, menuItems, emitted } = await prepare([ANN]);
    await openMenu();

    fixture.componentRef.setInput('disabled', true);
    await fixture.whenStable();
    const [item] = menuItems();
    if (!item) throw new Error('The menu closed');
    item.click();

    expect(item.getAttribute('aria-disabled')).toBe('true');
    expect(emitted).toEqual([]);
  });
});
