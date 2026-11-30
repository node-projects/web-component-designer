import { expect, test } from '@jest/globals';
import type { IDesignItem } from '../src/elements/item/IDesignItem';
import { AttributeAndPropertyChangeAction } from '../src/elements/services/undoService/transactionItems/AttributeAndPropertyChangeAction';

test.each([null, '', 'true'])('repeated undo restores the original Boolean attribute value %p', originalAttribute => {
  const element = { enabled: originalAttribute !== null };
  let attribute = originalAttribute;
  const item = {
    name: 'test-element',
    element,
    getAttribute: () => attribute,
    _withoutUndoSetAttribute: (_name: string, value: string) => {
      attribute = value;
      element.enabled = true;
    },
    _withoutUndoRemoveAttribute: () => {
      attribute = null;
      element.enabled = false;
    }
  } as unknown as IDesignItem;

  for (let cycle = 0; cycle < 2; cycle++) {
    const action = new AttributeAndPropertyChangeAction(item, 'enabled', 'enabled', null, element.enabled);
    expect(action.do()).toMatchObject([{ oldValue: originalAttribute, newValue: null }]);
    expect(attribute).toBeNull();
    expect(element.enabled).toBe(false);

    expect(action.undo()).toMatchObject([{ oldValue: null, newValue: originalAttribute }]);
    expect(attribute).toBe(originalAttribute);
    expect(element.enabled).toBe(originalAttribute !== null);
  }
});
