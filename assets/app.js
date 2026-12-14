
(function(){
function initCustomSelects(){
  document.querySelectorAll('.custom-select').forEach(function(cs){
    var targetId = cs.getAttribute('data-target');
    var filterKey = cs.getAttribute('data-filter');
    var realInput = targetId ? document.getElementById(targetId) : null;
    var trigger = cs.querySelector('.cs-trigger');
    var label = cs.querySelector('.cs-trigger-label');
    var arrow = cs.querySelector('.cs-arrow');
    var optionsBox = cs.querySelector('.cs-options');
    var otherWrap = document.getElementById('cs-other-wrap-' + cs.id.replace('cs-', ''));
    function close(){ optionsBox.classList.remove('cs-options-open'); arrow.classList.remove('cs-arrow-open'); }
    function open(){
      document.querySelectorAll('.cs-options.cs-options-open').forEach(function(o){ o.classList.remove('cs-options-open'); });
      document.querySelectorAll('.cs-arrow.cs-arrow-open').forEach(function(a){ a.classList.remove('cs-arrow-open'); });
      optionsBox.classList.add('cs-options-open'); arrow.classList.add('cs-arrow-open');
    }
    trigger.addEventListener('click', function(e){ e.stopPropagation(); optionsBox.classList.contains('cs-options-open') ? close() : open(); });
    optionsBox.querySelectorAll('.cs-option').forEach(function(opt){
      opt.addEventListener('click', function(e){
        e.stopPropagation();
        var val = opt.getAttribute('data-value');
        label.textContent = val || (filterKey ? ('All ' + filterKey + 's') : 'Select...');
        label.classList.add('cs-trigger-label-filled');
        close();
        if (realInput) {
          realInput.value = (val === 'Other') ? '' : val;
          realInput.dispatchEvent(new Event('input', {bubbles:true}));
        }
        if (otherWrap) {
          if (val === 'Other') {
            otherWrap.classList.add('cs-other-wrap-visible');
            var embed = otherWrap.querySelector('.cs-other-embed');
            if (embed && !embed.dataset.built) {
              embed.dataset.built = '1';
              var otherLabel = embed.getAttribute('data-other-label');
              var ti = document.createElement('input');
              ti.type = 'text'; ti.className = 'cs-other-input';
              ti.placeholder = 'Please specify your ' + otherLabel.toLowerCase().replace(/_/g,' ') + '...';
              ti.addEventListener('input', function(){ if (realInput) { realInput.value = ti.value; realInput.dispatchEvent(new Event('input', {bubbles:true})); } });
              embed.appendChild(ti);
            }
          } else {
            otherWrap.classList.remove('cs-other-wrap-visible');
          }
        }
        if (filterKey) applyFilters();
      });
    });
  });
  document.addEventListener('click', function(){
    document.querySelectorAll('.cs-options.cs-options-open').forEach(function(o){ o.classList.remove('cs-options-open'); });
    document.querySelectorAll('.cs-arrow.cs-arrow-open').forEach(function(a){ a.classList.remove('cs-arrow-open'); });
  });
}

function applyFilters(){
  var grid = document.getElementById('tender-grid');
  if (!grid) return;
  var box = document.getElementById('tender-search');
  var count = document.getElementById('tender-count');
  var q = box ? box.value.toLowerCase().trim() : '';
  var countryFilter = document.querySelector('#cs-filter-country .cs-option.cs-option-selected');
  var countrySel = document.getElementById('cs-filter-country');
  var sectorSel = document.getElementById('cs-filter-sector');
  var countryVal = countrySel ? countrySel.getAttribute('data-current') || '' : '';
  var sectorVal = sectorSel ? sectorSel.getAttribute('data-current') || '' : '';
  var cards = grid.querySelectorAll('.tender-card');
  var shown = 0;
  cards.forEach(function(c){
    var hay = c.getAttribute('data-search') || '';
    var matchQ = !q || hay.indexOf(q) !== -1;
    var matchCountry = !countryVal || c.getAttribute('data-country') === countryVal;
    var matchSector = !sectorVal || c.getAttribute('data-sector') === sectorVal;
    var match = matchQ && matchCountry && matchSector;
    c.style.display = match ? '' : 'none';
    if (match) shown++;
  });
  if (count) count.textContent = shown.toLocaleString() + ' of ' + cards.length.toLocaleString() + ' opportunities shown';
}

function initTenderFilters(){
  var search = document.getElementById('tender-search');
  if (search) search.addEventListener('input', applyFilters);
  ['cs-filter-country', 'cs-filter-sector'].forEach(function(id){
    var sel = document.getElementById(id);
    if (!sel) return;
    sel.querySelectorAll('.cs-option').forEach(function(opt){
      opt.addEventListener('click', function(){
        sel.setAttribute('data-current', opt.getAttribute('data-value'));
      });
    });
  });
  applyFilters();
}

function init(){ initCustomSelects(); initTenderFilters(); }
if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
