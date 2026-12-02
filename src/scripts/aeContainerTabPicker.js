/* -*- mode: javascript; tab-width: 8; indent-tabs-mode: nil; js-indent-level: 2 -*- */
/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

class aeContainerTabPicker
{
  constructor(aID)
  {
    this._pickerID = aID;
  }


  init(aMenuItemElt, aContextualIdentities)
  {
    aMenuItemElt.addClass("ae-cntr-tab-picker-mnu");

    // If container tabs are disabled, or there are no containers defined, then
    // the menu item should be hidden. This should already be controlled by the
    // `visible()` menu item callback.
    if (!browser.contextualIdentities) {
      return;
    }
    if (aContextualIdentities.length == 0) {
      return;
    }

    let ul = document.createElement("ul");
    ul.role = "group";

    for (let identity of aContextualIdentities) {
      let li = document.createElement("li");
      li.classList.add("container-tab-btn");
      li.title = identity.name;
      li.dataset.cntrName = identity.name;
      li.dataset.cntrColor = identity.color;
      li.dataset.cookieStoreId = identity.cookieStoreId;

      let imgSpan = document.createElement("span");
      imgSpan.classList.add("container-tab-btn-icon", `cntr-color-${identity.color}`);
      let img = document.createElement("img");
      img.src = identity.iconUrl;

      imgSpan.append(img);
      li.append(imgSpan);
      ul.append(li);
    }

    let span = document.createElement("span");
    span.id = this._pickerID;
    span.append(browser.i18n.getMessage("mnuOpenCntrTab"));
    span.append(ul);

    aMenuItemElt.append($(span));
  }


  update(aMenuItemElt, aContextualIdentities)
  {
    let spanElt = $(`#${this._pickerID}`);
    spanElt.remove();

    this.init(aMenuItemElt, aContextualIdentities);
  }
}
