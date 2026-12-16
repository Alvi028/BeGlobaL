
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
    var search = cs.querySelector('.cs-search');
    var otherWrap = document.getElementById('cs-other-wrap-' + cs.id.replace('cs-', ''));
    function close(){ optionsBox.classList.remove('cs-options-open'); arrow.classList.remove('cs-arrow-open'); }
    function filterOptions(q){
      q = q.toLowerCase();
      optionsBox.querySelectorAll('.cs-option').forEach(function(opt){
        var txt = opt.textContent.toLowerCase();
        opt.style.display = (!q || txt.indexOf(q) !== -1) ? '' : 'none';
      });
    }
    function open(){
      document.querySelectorAll('.cs-options.cs-options-open').forEach(function(o){ if (o !== optionsBox) o.classList.remove('cs-options-open'); });
      document.querySelectorAll('.cs-arrow.cs-arrow-open').forEach(function(a){ if (a !== arrow) a.classList.remove('cs-arrow-open'); });
      optionsBox.classList.add('cs-options-open'); arrow.classList.add('cs-arrow-open');
      if (search) { search.value = ''; filterOptions(''); setTimeout(function(){ search.focus(); }, 0); }
    }
    trigger.addEventListener('click', function(e){ e.stopPropagation(); optionsBox.classList.contains('cs-options-open') ? close() : open(); });
    if (search) {
      search.addEventListener('click', function(e){ e.stopPropagation(); });
      search.addEventListener('keydown', function(e){ e.stopPropagation(); });
      search.addEventListener('input', function(){ filterOptions(search.value); });
    }
    optionsBox.querySelectorAll('.cs-option').forEach(function(opt){
      opt.addEventListener('click', function(e){
        e.stopPropagation();
        var val = opt.getAttribute('data-value');
        label.textContent = opt.textContent;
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
  var countrySel = document.getElementById('cs-filter-country');
  var sectorSel = document.getElementById('cs-filter-sector');
  var typeSel = document.getElementById('cs-filter-opptype');
  var countryVal = countrySel ? countrySel.getAttribute('data-current') || '' : '';
  var sectorVal = sectorSel ? sectorSel.getAttribute('data-current') || '' : '';
  var typeVal = typeSel ? typeSel.getAttribute('data-current') || '' : '';
  var cards = grid.querySelectorAll('.tender-card');
  var shown = 0;
  cards.forEach(function(c){
    var hay = c.getAttribute('data-search') || '';
    var matchQ = !q || hay.indexOf(q) !== -1;
    var matchCountry = !countryVal || c.getAttribute('data-country') === countryVal;
    var matchSector = !sectorVal || c.getAttribute('data-sector') === sectorVal;
    var matchType = !typeVal || c.getAttribute('data-opptype') === typeVal;
    var match = matchQ && matchCountry && matchSector && matchType;
    c.style.display = match ? '' : 'none';
    if (match) shown++;
  });
  if (count) count.textContent = shown.toLocaleString() + ' of ' + cards.length.toLocaleString() + ' opportunities shown';
}

function selectFilterValue(selId, value){
  var sel = document.getElementById(selId);
  if (!sel || !value) return;
  sel.setAttribute('data-current', value);
  var label = sel.querySelector('.cs-trigger-label');
  var match = null;
  sel.querySelectorAll('.cs-option').forEach(function(opt){
    if (opt.getAttribute('data-value') === value) match = opt;
  });
  if (label && match) { label.textContent = match.textContent; label.classList.add('cs-trigger-label-filled'); }
}

function initTenderFilters(){
  var search = document.getElementById('tender-search');
  if (search) search.addEventListener('input', applyFilters);
  ['cs-filter-country', 'cs-filter-sector', 'cs-filter-opptype'].forEach(function(id){
    var sel = document.getElementById(id);
    if (!sel) return;
    sel.querySelectorAll('.cs-option').forEach(function(opt){
      opt.addEventListener('click', function(){
        sel.setAttribute('data-current', opt.getAttribute('data-value'));
      });
    });
  });
  try {
    var params = new URLSearchParams(window.location.search);
    if (params.get('country')) selectFilterValue('cs-filter-country', params.get('country'));
    if (params.get('sector')) selectFilterValue('cs-filter-sector', params.get('sector'));
    if (params.get('type')) selectFilterValue('cs-filter-opptype', params.get('type'));
    if (params.get('q') && search) search.value = params.get('q');
  } catch (e) {}
  applyFilters();
}

function openOppModal(idx){
  var dataEl = document.getElementById('tender-data');
  var overlay = document.getElementById('opp-modal-overlay');
  if (!dataEl || !overlay) return;
  var list;
  try { list = JSON.parse(dataEl.textContent); } catch(e) { return; }
  var t = list[idx];
  if (!t) return;
  document.getElementById('opp-modal-title').textContent = t.title;
  document.getElementById('opp-modal-agency').textContent = t.agency || 'Not specified';
  document.getElementById('opp-modal-country').textContent = t.country || 'Not specified';
  document.getElementById('opp-modal-sector').textContent = t.sector || 'Not specified';
  document.getElementById('opp-modal-type').textContent = t.opp_type_label || 'Not specified';
  document.getElementById('opp-modal-deadline').textContent = t.deadline_fmt || 'Not specified';
  document.getElementById('opp-modal-link').href = t.url;
  overlay.classList.add('opp-modal-open');
  document.body.style.overflow = 'hidden';
}

function closeOppModal(){
  var overlay = document.getElementById('opp-modal-overlay');
  if (!overlay) return;
  overlay.classList.remove('opp-modal-open');
  document.body.style.overflow = '';
}

function initOppModal(){
  var grid = document.getElementById('tender-grid');
  if (!grid) return;
  grid.querySelectorAll('.tender-card').forEach(function(c){
    c.addEventListener('click', function(){ openOppModal(c.getAttribute('data-idx')); });
    c.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openOppModal(c.getAttribute('data-idx')); } });
  });
  var overlay = document.getElementById('opp-modal-overlay');
  if (overlay) {
    overlay.addEventListener('click', function(e){ if (e.target === overlay) closeOppModal(); });
    var closeBtn = document.getElementById('opp-modal-close');
    if (closeBtn) closeBtn.addEventListener('click', closeOppModal);
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape') closeOppModal(); });
  }
}

function init(){ initCustomSelects(); initTenderFilters(); initOppModal(); }
if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
