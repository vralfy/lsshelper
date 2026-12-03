document.lss_helper.getHelperContainer = () => {
    var container = document.getElementById('lss_helper');
    if (!container) {
        container = document.createElement("div");
        const buildings = document.getElementById('buildings_outer');
        buildings.insertAdjacentElement('afterend', container);
    }
    container.id = 'lss_helper';
    container.classList = 'col-sm-12 col-md-8 overview_outer bigMapWindow';
    var innerContainer = document.getElementById('lss_helper_container');
    if (!innerContainer) {
        const panel = document.createElement('div');
        panel.classList = 'panel panel-default';
        container.append(panel);

        const panelHeader = document.createElement('div');
        panelHeader.classList = 'panel-heading big_map_window_head';
        panelHeader.innerHTML = 'Leitstellenspiel Helper';
        panelHeader.onclick = () => {
            document.lss_helper.updateLists(-1);
        };
        panel.append(panelHeader);

        const body = document.createElement('div');
        body.classList = 'panel-body';
        panel.append(body);

        const bsContainer = document.createElement('div');
        bsContainer.classList = "container-fluid";
        body.append(bsContainer);

        innerContainer = document.createElement('div');
        innerContainer.classList = 'row';
        innerContainer.id = 'lss_helper_container';
        bsContainer.append(innerContainer);
    }
    return innerContainer;
};

// Own panel box next to the game boxes (map, missions, ...) and the helper box, e.g. the vehicle lists.
// Placed by script.layout.js (add the outer id to layoutBoxes); without the layout it floats like the helper box.
// Returns the inner content element (<id>_container) or null if the game page is not ready yet.
document.lss_helper.getBoxContainer = (id, title, cls) => {
 let inner = document.getElementById(id + '_container');
 if (inner) {
  return inner;
 }

 let box = document.getElementById(id);
 if (!box) {
  const anchor = document.getElementById('lss_helper') || document.getElementById('buildings_outer');
  if (!anchor) {
   return null;
  }
  box = document.createElement('div');
  box.id = id;
  box.className = cls || 'col-sm-12 col-md-4 overview_outer bigMapWindow';
  anchor.insertAdjacentElement('afterend', box);
 }

 const panel = document.createElement('div');
 panel.className = 'panel panel-default';
 box.append(panel);

 const heading = document.createElement('div');
 heading.className = 'panel-heading big_map_window_head';
 heading.textContent = title;
 panel.append(heading);

 const body = document.createElement('div');
 body.className = 'panel-body';
 panel.append(body);

 inner = document.createElement('div');
 inner.id = id + '_container';
 inner.className = 'lss_box_container';
 body.append(inner);
 return inner;
};
