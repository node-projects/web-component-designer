import { bindDesignerUiTranslation } from '../../services/translationService/DesignerUiTranslation.js';
import { ServiceContainer } from '../../services/ServiceContainer.js';
import { BaseCustomWebComponentLazyAppend, css, Disposable, html } from '@node-projects/base-custom-webcomponent';
import { PropertyGrid } from './PropertyGrid.js';
import { InstanceServiceContainer } from '../../services/InstanceServiceContainer.js';
import { IDesignItem } from '../../item/IDesignItem.js';
import { sleep } from '../../helper/Helper.js';
import { NodeType } from '../../item/NodeType.js';
import { PropertyGridPropertyList } from './PropertyGridPropertyList.js';
import { ContentAndIdPropertiesService } from '../../services/propertiesService/services/ContentAndIdPropertiesService.js';
import { IProperty } from '../../services/propertiesService/IProperty.js';
import { IContextMenuItem } from '../../helper/contextMenu/IContextMenuItem.js';
import { ContextMenu } from '../../helper/contextMenu/ContextMenu.js';
//import { doesContentChangeAffectDesignItems } from '../../services/contentService/IContentChanged.js';

export class PropertyGridWithHeader extends BaseCustomWebComponentLazyAppend {

  static readonly observedAttributes = ['appearance'];
  static readonly properties = { appearance: String };
  public get appearance(): 'classic' | 'modern' {
    return this.getAttribute('appearance') === 'modern' ? 'modern' : 'classic';
  }
  public set appearance(value: 'classic' | 'modern') {
    this.setAttribute('appearance', value);
  }
  attributeChangedCallback() {
    if (this.propertyGrid)
      this.propertyGrid.appearance = this.appearance;
  }

  static override readonly style = css`
    :host {
      display: block;
      height: 100%;
      user-select: none;
      -webkit-user-select: none;
      background: var(--wcd-property-grid-background, var(--medium-grey, var(--wcd-color-surface-raised, #2f3545)));
      color: var(--wcd-color-text, white);
    }
    div.root {
      display: grid;
      grid-template-columns: 11px 11px auto 1fr auto;
      padding: 3px 6px;
      font-family: monospace; 
      align-items: center;
    }
    .desc {
      font-weight: 700;
      font-size: 10px;
      margin-right: 5px;
    }
    input {
      background: var(--wcd-property-grid-background, var(--medium-grey, var(--wcd-color-surface-raised, #2f3545)));
      border: solid 1px var(--wcd-color-border, gray);
      color: var(--wcd-color-text, white);
      width: calc(100% - 6px);
    }
    #type {
      color: var(--wcd-property-grid-header-highlight-color, wheat);
      white-space: nowrap;
      overflow: hidden;
      font-size: 12px;
      height: 20px;
      border: none;
    }
    #pg {
      height: calc(100% - 64px);
    }
    .inspector-heading { display: none; }
    :host([appearance="modern"]) {
      color-scheme: light dark;
      display: flex;
      flex-direction: column;
      font-family: var(--wcd-property-grid-font-family, system-ui, sans-serif);
      background: var(--wcd-property-grid-background, var(--wcd-color-surface, light-dark(#ffffff, #20242b)));
      color: var(--wcd-property-grid-text-color, var(--wcd-color-text, light-dark(#283344, #e8edf4)));
    }
    :host([appearance="modern"]) .inspector-heading {
      display: block;
      padding: 14px 16px 4px;
      font-size: 16px;
      font-weight: 600;
    }
    :host([appearance="modern"]) .root {
      flex: none;
      padding: 8px 16px 14px;
      gap: 5px 3px;
      font-family: inherit;
      border-bottom: 1px solid var(--wcd-color-border, light-dark(#e0e6ed, #3b4452));
    }
    :host([appearance="modern"]) .desc { font-size: 12px; font-weight: 400; }
    :host([appearance="modern"]) input {
      box-sizing: border-box;
      min-width: 0;
      width: 100%;
      padding: 5px 8px;
      font: inherit;
      font-size: 13px;
      border-radius: 4px;
      color: inherit;
      background: transparent;
      border-color: var(--wcd-color-border, light-dark(#e0e6ed, #3b4452));
    }
    :host([appearance="modern"]) #type { height: auto; color: inherit; padding-left: 0; }
    :host([appearance="modern"]) #idRect,
    :host([appearance="modern"]) #innerRect,
    :host([appearance="modern"]) #contentRect {
      border: none !important;
      border-radius: 50%;
      width: 5px !important;
      height: 5px !important;
      background: var(--wcd-color-text-muted, light-dark(#677489, #a6b3c5)) !important;
      opacity: .5;
      cursor: pointer;
    }
    :host([appearance="modern"]) .root [data-value-type="none"] { visibility: hidden; }
    :host([appearance="modern"]) .root [data-value-type="bound"] {
      background: var(--wcd-color-accent, #2168cc) !important;
      opacity: 1;
    }
    :host([appearance="modern"]) input:focus-visible { outline: 2px solid var(--wcd-color-focus, var(--wcd-color-accent, #2168cc)); outline-offset: 1px; }
    :host([appearance="modern"]) #pg { flex: 1; min-height: 0; height: auto; }
    `;

  static override readonly template = html`
  <div class="inspector-heading" data-wcd-i18n-text="Properties">Properties</div>
  <div class="root">
    <span style="grid-column: span 3;" class="desc" data-wcd-i18n-text="Type:">Type:</span><input type="text" readonly id="type">
    <button id="config" style="display: none; grid-column: 5; grid-row: span 3; height: calc(100% - 10px); margin-left: 10px;" data-wcd-i18n-text="config">config</button>
    <div title="id" data-wcd-i18n-title="id" id="idRect" style="grid-column: 1; width: 7px; height: 7px; border: 1px solid white;"></div>
    <span id="idSpan" style="grid-column: span 2;" class="desc" data-wcd-i18n-text="Id:">Id:</span><input type="text" id="id">
    <div title="innerHTML" data-wcd-i18n-title="innerHTML" id="innerRect" style="grid-column: 1; width: 7px; height: 7px; border: 1px solid white;"></div>
    <div title="textContent" data-wcd-i18n-title="textContent" id="contentRect" style="width: 7px; height: 7px; border: 1px solid white;"></div>
    <span id="contentSpan" class="desc" data-wcd-i18n-text="Content:">Content:</span><input type="text" id="content">
  </div>
  <node-projects-web-component-designer-property-grid id="pg"></node-projects-web-component-designer-property-grid>`

  public propertyGrid: PropertyGrid;

  private _type: HTMLInputElement;
  private _id: HTMLInputElement;
  private _content: HTMLInputElement;
  private _selectionChangedHandler: Disposable;
  private _instanceServiceContainer: InstanceServiceContainer;
  private _idRect: HTMLDivElement;
  private _contentRect: HTMLDivElement;
  private _innerRect: HTMLDivElement;
  private _propertiesService: ContentAndIdPropertiesService;
  private _configButton: HTMLButtonElement;

  constructor() {
    super();
    this._restoreCachedInititalValues();

    this._type = this._getDomElement<HTMLInputElement>('type');
    this._id = this._getDomElement<HTMLInputElement>('id');
    this._content = this._getDomElement<HTMLInputElement>('content');
    this.propertyGrid = this._getDomElement<PropertyGrid>('pg');
    this.propertyGrid.appearance = this.appearance;
    this._idRect = this._getDomElement<HTMLDivElement>('idRect');
    this._contentRect = this._getDomElement<HTMLDivElement>('contentRect');
    this._innerRect = this._getDomElement<HTMLDivElement>('innerRect');
    this._configButton = this._getDomElement<HTMLButtonElement>('config');
    this._configButton.onclick = async () => {
      const srv = await this.serviceContainer?.getLastServiceWhereAsync('configUiService', async x => await x.hasConfigUi(this._instanceServiceContainer.selectionService.primarySelection));
      const ui = await srv.getConfigUi(this._instanceServiceContainer.selectionService.primarySelection);
      this.serviceContainer.globalContext.showConfigClicked.emit({ designItem: this._instanceServiceContainer.selectionService.primarySelection, configUi: ui });
    }

    this._propertiesService = new ContentAndIdPropertiesService();
    this._idRect.oncontextmenu = (event) => {
      event.preventDefault();
      if (!this._instanceServiceContainer.selectionService.primarySelection?.isRootItem)
        this._openContextMenu(event, this._instanceServiceContainer.selectionService.selectedElements, this._propertiesService.idProperty);
    };
    this._contentRect.oncontextmenu = (event) => {
      event.preventDefault();
      if (!this._instanceServiceContainer.selectionService.primarySelection?.isRootItem)
        this._openContextMenu(event, this._instanceServiceContainer.selectionService.selectedElements, this._propertiesService.contentProperty);
    };
    this._innerRect.oncontextmenu = (event) => {
      event.preventDefault();
      if (!this._instanceServiceContainer.selectionService.primarySelection?.isRootItem)
        this._openContextMenu(event, this._instanceServiceContainer.selectionService.selectedElements, this._propertiesService.innerHtmlProperty);
    };

    this._id.onkeydown = e => {
      if (e.key == 'Enter')
        this._instanceServiceContainer.selectionService.primarySelection.id = this._id.value;
      else if (e.key == 'Escape') {
        this._id.value = this._instanceServiceContainer.selectionService.primarySelection?.id ?? '';
        e.preventDefault();
        e.stopPropagation();
      }
      PropertyGridPropertyList.refreshIsSetElementAndEditorForDesignItems(this._idRect, this._propertiesService.idProperty, this._instanceServiceContainer.selectionService.selectedElements, this._propertiesService);
    }
    this._content.onkeydown = e => {
      if (e.key == 'Enter') {
        this._instanceServiceContainer.selectionService.primarySelection.content = this._content.value;
        this._content.title = this._content.value;
      } else if (e.key == 'Escape') {
        this._content.value = this._instanceServiceContainer.selectionService.primarySelection?.element?.textContent ?? '';
        e.preventDefault();
        e.stopPropagation();
      }
      PropertyGridPropertyList.refreshIsSetElementAndEditorForDesignItems(this._contentRect, this._propertiesService.contentProperty, this._instanceServiceContainer.selectionService.selectedElements, this._propertiesService);
      PropertyGridPropertyList.refreshIsSetElementAndEditorForDesignItems(this._innerRect, this._propertiesService.innerHtmlProperty, this._instanceServiceContainer.selectionService.selectedElements, this._propertiesService);
    }

    let pSel: IDesignItem
    this._id.onfocus = e => {
      pSel = this._instanceServiceContainer.selectionService.primarySelection;
    }
    this._id.onblur = e => {
      if (pSel)
        pSel.id = this._id.value;
      pSel = null;
      PropertyGridPropertyList.refreshIsSetElementAndEditorForDesignItems(this._idRect, this._propertiesService.idProperty, this._instanceServiceContainer.selectionService.selectedElements, this._propertiesService);
    }
  }

  private _uiTranslation: { dispose(): void };
  connectedCallback() {
    this._uiTranslation?.dispose();
    const container = this.propertyGrid?.serviceContainer;
    if (container) this._uiTranslation = bindDesignerUiTranslation(this.shadowRoot, container);
  }
  disconnectedCallback() { this._uiTranslation?.dispose(); }

  public set serviceContainer(value: ServiceContainer) {
    this._uiTranslation?.dispose();
    if (value) this._uiTranslation = bindDesignerUiTranslation(this.shadowRoot, value);
    this.propertyGrid.serviceContainer = value;
  }

  public set instanceServiceContainer(value: InstanceServiceContainer) {
    const currentContainer = value;
    this._instanceServiceContainer = currentContainer;
    this._selectionChangedHandler?.dispose();
    this._selectionChangedHandler = undefined;
    if (currentContainer) {
      this._selectionChangedHandler = currentContainer.selectionService.onSelectionChanged.on(async e => {
        this.propertyGrid.instanceServiceContainer = currentContainer;
        await sleep(20); // delay assignment a little bit, so onblur above could still set the value.
        await this._refreshHeaderForCurrentSelection(currentContainer);
      });
      this._refreshHeaderForCurrentSelection(currentContainer);
    } else {
      this._configButton.style.display = 'none';
      
      this._id.value = '';
      this._content.value = '';
      this._id.disabled = true;
      this._content.disabled = true;

      this._idRect.style.background = '';
      this._contentRect.style.background = '';
      this._innerRect.style.background = '';
      this._type.value = ":host";
    }
    this.propertyGrid.instanceServiceContainer = currentContainer;
  }

  private async _refreshHeaderForCurrentSelection(currentContainer: InstanceServiceContainer) {
    if (currentContainer !== this._instanceServiceContainer) return;
    if (!currentContainer?.selectionService?.primarySelection || currentContainer.selectionService.primarySelection?.isRootItem) {
      this._configButton.style.display = 'none';

      this._id.value = '';
      this._content.value = '';
      this._id.disabled = true;
      this._content.disabled = true;

      this._idRect.style.background = '';
      this._contentRect.style.background = '';
      this._innerRect.style.background = '';
      this._type.value = ":host";
      this._type.title = this._type.value;
      return;
    }

    this._id.disabled = false;
    this._content.disabled = false;

    const srv = await this.serviceContainer?.getLastServiceWhereAsync('configUiService', x => x.hasConfigUi(currentContainer.selectionService.primarySelection));
    if (currentContainer !== this._instanceServiceContainer) return;
    if (srv) {
      this._configButton.style.display = 'block';
    } else {
      this._configButton.style.display = 'none';
    }

    if (currentContainer.selectionService.primarySelection?.nodeType == NodeType.Element) {
      this._type.value = currentContainer.selectionService.primarySelection?.name ?? '';
    } else {
      this._type.value = currentContainer.selectionService.primarySelection?.node?.nodeName ?? '';
    }
    this._type.title = this._type.value;
    this._id.value = currentContainer.selectionService.primarySelection?.id ?? '';
    if (currentContainer.selectionService.primarySelection?.element?.nodeType != NodeType.Element) {
      this._content.value = currentContainer.selectionService.primarySelection?.content ?? '';
    } else if (currentContainer.selectionService.primarySelection?.element?.children?.length <= 0)
      this._content.value = currentContainer.selectionService.primarySelection?.content ?? '';
    else
      this._content.value = ''
    this._content.title = this._content.value;

    PropertyGridPropertyList.refreshIsSetElementAndEditorForDesignItems(this._idRect, this._propertiesService.idProperty, currentContainer.selectionService.selectedElements, this._propertiesService);
    PropertyGridPropertyList.refreshIsSetElementAndEditorForDesignItems(this._contentRect, this._propertiesService.contentProperty, currentContainer.selectionService.selectedElements, this._propertiesService);
    PropertyGridPropertyList.refreshIsSetElementAndEditorForDesignItems(this._innerRect, this._propertiesService.innerHtmlProperty, currentContainer.selectionService.selectedElements, this._propertiesService);
  }

  private _openContextMenu(event: MouseEvent, designItems: IDesignItem[], property: IProperty) {
    let ctxMenuItems: IContextMenuItem[];
    if (this.propertyGrid.propertyContextMenuProvider)
      ctxMenuItems = this.propertyGrid.propertyContextMenuProvider(designItems, property)
    if (!ctxMenuItems)
      ctxMenuItems = property.service.getContextMenu(designItems, property);
    ContextMenu.show(ctxMenuItems, event);
  }
}

customElements.define('node-projects-web-component-designer-property-grid-with-header', PropertyGridWithHeader);
