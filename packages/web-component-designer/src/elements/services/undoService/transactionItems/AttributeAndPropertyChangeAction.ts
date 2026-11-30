import { ITransactionItem } from '../ITransactionItem.js';
import { IDesignItem } from '../../../item/IDesignItem.js';
import { IBinding } from '../../../item/IBinding.js';
import { IContentChanged } from '../../InstanceServiceContainer.js';

export class AttributeAndPropertyChangeAction implements ITransactionItem {

  constructor(designItem: IDesignItem, attributeName: string, propertyName: string, newValue: any | IBinding | null, oldValue: any | IBinding | null) {
    this.title = "Change Attribute & Property" + attributeName + " of &lt;" + designItem.name + "&gt;";

    this.designItem = designItem;
    this.attributeName = attributeName;
    this.propertyName = propertyName;
    this.newValue = newValue;
    this.oldValue = oldValue;
    this.oldAttributeValue = designItem.getAttribute(attributeName) ?? null;
  }

  title?: string;

  get affectedItems() {
    return [this.designItem];
  }

  undo(): IContentChanged[] | null {
    return this.apply(this.oldValue, this.oldAttributeValue, this.newAttributeValue);
  }

  do(): IContentChanged[] | null {
    return this.apply(this.newValue, this.newAttributeValue, this.oldAttributeValue);
  }

  private get newAttributeValue(): string | null {
    return this.newValue == null ? null : this.newValue.toString();
  }

  private apply(propertyValue: any, attributeValue: string | null, previousAttributeValue: string | null): IContentChanged[] {
    this.designItem.element[this.propertyName] = propertyValue;
    if (attributeValue === null)
      this.designItem._withoutUndoRemoveAttribute(this.attributeName);
    else
      this.designItem._withoutUndoSetAttribute(this.attributeName, attributeValue);
    return [{ changeType: 'changed', designItems: this.affectedItems, type: 'attribute', name: this.attributeName, oldValue: previousAttributeValue, newValue: attributeValue }];
  }

  public designItem: IDesignItem;
  public attributeName: any;
  public propertyName: any;
  public newValue: any;
  public oldValue: any;
  private readonly oldAttributeValue: string | null;

  mergeWith(other: ITransactionItem) {
    if (other instanceof AttributeAndPropertyChangeAction && this.designItem === other.designItem && this.attributeName === other.attributeName && this.propertyName === other.propertyName) {
      this.newValue = other.newValue;
      return true;
    }
    return false
  }
}