import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { ComponentFixture, ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { provideIonicAngular } from '@ionic/angular';
import { IonicSelectableModalComponent } from './ionic-selectable-modal.component';
import { IonicSelectableComponent } from './ionic-selectable.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, IonicSelectableComponent],
  template: `
    <ionic-selectable [formControl]="control" [items]="ports"
      itemValueField="id" itemTextField="name" placeholder="Choose a port" />
  `
})
class TestHostComponent {
  readonly ports = [{ id: 1, name: 'Tokai' }];
  readonly control = new FormControl(this.ports[0]);
  readonly select = viewChild.required(IonicSelectableComponent);
}

describe('IonicSelectable change notifications', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let select: IonicSelectableComponent;
  let host: HTMLElement;
  const brake = { id: 2, name: 'Brake' };

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideIonicAngular(), { provide: ComponentFixtureAutoDetect, useValue: true }]
    });
    fixture = TestBed.createComponent(TestHostComponent);
    await fixture.whenStable();
    select = fixture.componentInstance.select();
    host = fixture.nativeElement;
  });

  // Ionic attaches the overlay as a separate view, outside the host component.
  async function mountModal(): Promise<HTMLElement> {
    const modal = TestBed.createComponent(IonicSelectableModalComponent);
    modal.componentInstance.selectComponent = select;
    await modal.whenStable();
    return modal.nativeElement;
  }

  it('renders programmatic form writes and resets without another user event', async () => {
    const { control } = fixture.componentInstance;
    expect(host.textContent).toContain('Tokai');
    control.setValue(brake);
    await fixture.whenStable();
    expect(host.textContent).toContain('Brake');
    control.reset();
    await fixture.whenStable();
    expect(host.textContent).toContain('Choose a port');
  });

  it('reflects disabled state on the native button', async () => {
    const { control } = fixture.componentInstance;
    const button = host.querySelector('button')!;
    control.disable();
    await fixture.whenStable();
    expect(button.disabled).toBeTrue();
    control.enable();
    await fixture.whenStable();
    expect(button.disabled).toBeFalse();
  });

  it('updates the overlay when an asynchronous search finishes', async () => {
    const modal = await mountModal();
    select.startSearch();
    await fixture.whenStable();
    expect(modal.querySelector('.ionic-selectable-spinner ion-spinner')).not.toBeNull();
    select.items = [brake];
    select.endSearch();
    await fixture.whenStable();
    expect(modal.querySelector('.ionic-selectable-spinner')).toBeNull();
    expect(modal.textContent).toContain('Brake');
    expect(modal.textContent).not.toContain('Tokai');
  });

  it('renders an imperative selection in the open overlay', async () => {
    const modal = await mountModal();
    select.toggleItems(true, fixture.componentInstance.ports);
    await fixture.whenStable();
    expect(modal.querySelector('.ionic-selectable-item-is-selected')).not.toBeNull();
    select.toggleItems(false);
    await fixture.whenStable();
    expect(modal.querySelector('.ionic-selectable-item-is-selected')).toBeNull();
  });

  it('completes additions without relying on another items change', async () => {
    const modal = await mountModal();
    await select.addItem(brake);
    await fixture.whenStable();
    expect(modal.textContent).toContain('Brake');
  });

  it('completes deletion even without two-way items binding', async () => {
    const modal = await mountModal();
    await select.deleteItem(fixture.componentInstance.ports[0]);
    await fixture.whenStable();
    expect(modal.textContent).toContain('No items found.');
    expect(host.textContent).toContain('Choose a port');
    expect(fixture.componentInstance.ports.length).toBe(1);
  });
});
