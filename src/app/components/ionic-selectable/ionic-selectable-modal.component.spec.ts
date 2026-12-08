import { Component, reflectComponentType, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { IonicSelectableModalComponent } from './ionic-selectable-modal.component';
import { IonicSelectableComponent } from './ionic-selectable.component';

@Component({
  imports: [IonicSelectableComponent],
  template: `
    <ionic-selectable
      [items]="ports"
      itemValueField="id"
      itemTextField="name">
    </ionic-selectable>
  `
})
class UseSetInputApiHostComponent {
  ports = [{ id: 1, name: 'Tokai' }, { id: 2, name: 'Vladivostok' }];
  selectable = viewChild.required(IonicSelectableComponent);
}

describe('IonicSelectableModalComponent', () => {
  it('should declare selectComponent as an input so Ionic setInput() (useSetInputAPI) can assign it', () => {
    const inputs = reflectComponentType(IonicSelectableModalComponent)?.inputs ?? [];

    expect(inputs.some(input => input.propName === 'selectComponent')).toBeTrue();
  });

  describe('with useSetInputAPI', () => {
    let fixture: ComponentFixture<UseSetInputApiHostComponent>;

    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [UseSetInputApiHostComponent],
        providers: [provideIonicAngular({ useSetInputAPI: true })],
      }).compileComponents();

      fixture = TestBed.createComponent(UseSetInputApiHostComponent);
      fixture.detectChanges();
    });

    afterEach(async () => {
      const selectable = fixture.componentInstance.selectable();
      if (selectable.isOpened) {
        await selectable.close();
      }
    });

    it('should open the modal with the select component assigned', async () => {
      const selectable = fixture.componentInstance.selectable();

      await selectable.open();

      expect(selectable.isOpened).toBeTrue();
      expect(selectable._modalComponent?.selectComponent).toBe(selectable);
    });
  });
});
