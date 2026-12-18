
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

var TENDER_PAGE_SIZE = 50;
var tenderFilteredCards = [];   // cards currently matching the search/filters, in document order
var tenderCurrentPage = 1;

function checkedFilterValues(key){
  // every checked box's value within one sidebar group - an empty set means 'no restriction',
  // a non-empty set means 'match ANY of these' (checking two countries shows opportunities from
  // either one, not just their intersection)
  var group = document.querySelector('.filter-group[data-filter-key="' + key + '"]');
  var vals = [];
  if (group) group.querySelectorAll('input[type=checkbox]:checked').forEach(function(cb){ vals.push(cb.value); });
  return vals;
}

function applyFilters(){
  var grid = document.getElementById('tender-grid');
  if (!grid) return;
  var box = document.getElementById('tender-search');
  var q = box ? box.value.toLowerCase().trim() : '';
  var countryVals = checkedFilterValues('country');
  var sectorVals = checkedFilterValues('sector');
  var typeVals = checkedFilterValues('opptype');
  var agencyVals = checkedFilterValues('agency');
  var platformVals = checkedFilterValues('platform');
  var pubFrom = (document.getElementById('tender-published-from') || {}).value || '';
  var pubTo = (document.getElementById('tender-published-to') || {}).value || '';
  var ddlFrom = (document.getElementById('tender-deadline-from') || {}).value || '';
  var ddlTo = (document.getElementById('tender-deadline-to') || {}).value || '';
  var cards = Array.prototype.slice.call(grid.querySelectorAll('.tender-card'));
  tenderFilteredCards = cards.filter(function(c){
    var hay = c.getAttribute('data-search') || '';
    var identified = c.getAttribute('data-identified') || '';
    var deadlineIso = c.getAttribute('data-deadline-iso') || '';
    var matchQ = !q || hay.indexOf(q) !== -1;
    var matchCountry = !countryVals.length || countryVals.indexOf(c.getAttribute('data-country')) !== -1;
    var matchSector = !sectorVals.length || sectorVals.indexOf(c.getAttribute('data-sector')) !== -1;
    var matchType = !typeVals.length || typeVals.indexOf(c.getAttribute('data-opptype')) !== -1;
    var matchAgency = !agencyVals.length || agencyVals.indexOf(c.getAttribute('data-agency')) !== -1;
    var matchPlatform = !platformVals.length || platformVals.indexOf(c.getAttribute('data-platform')) !== -1;
    var matchPubFrom = !pubFrom || (identified !== '' && identified >= pubFrom);
    var matchPubTo = !pubTo || (identified !== '' && identified <= pubTo);
    var matchDdlFrom = !ddlFrom || (deadlineIso !== '' && deadlineIso >= ddlFrom);
    var matchDdlTo = !ddlTo || (deadlineIso !== '' && deadlineIso <= ddlTo);
    return matchQ && matchCountry && matchSector && matchType && matchAgency && matchPlatform
      && matchPubFrom && matchPubTo && matchDdlFrom && matchDdlTo;
  });
  // Always show the soonest-closing opportunities first, never in whatever order they happened to be
  // added - a card with no known deadline sorts to the end rather than (wrongly) first.
  tenderFilteredCards.sort(function(a, b){
    var da = a.getAttribute('data-deadline-iso') || '';
    var db = b.getAttribute('data-deadline-iso') || '';
    if (!da && !db) return 0;
    if (!da) return 1;
    if (!db) return -1;
    return da < db ? -1 : (da > db ? 1 : 0);
  });
  tenderCurrentPage = 1;   // a changed search/filter always starts back at page 1
  renderTenderPage();
}

function renderTenderPage(){
  var grid = document.getElementById('tender-grid');
  if (!grid) return;
  var count = document.getElementById('tender-count');
  var allCards = grid.querySelectorAll('.tender-card');
  var totalPages = Math.max(1, Math.ceil(tenderFilteredCards.length / TENDER_PAGE_SIZE));
  if (tenderCurrentPage > totalPages) tenderCurrentPage = totalPages;
  var start = (tenderCurrentPage - 1) * TENDER_PAGE_SIZE;
  var onThisPage = tenderFilteredCards.slice(start, start + TENDER_PAGE_SIZE);
  allCards.forEach(function(c){ c.style.display = 'none'; });
  // Re-append in sorted order: a CSS grid lays its children out in DOM order, not in whatever order
  // this array happens to be in, and appendChild on a node already in the document moves it rather
  // than duplicating it - so this is what actually makes the soonest-deadline-first sort visible.
  onThisPage.forEach(function(c){ c.style.display = ''; grid.appendChild(c); });
  if (count) {
    count.textContent = tenderFilteredCards.length.toLocaleString() + ' of ' + allCards.length.toLocaleString() + ' opportunities shown'
      + (totalPages > 1 ? (' \u2014 page ' + tenderCurrentPage + ' of ' + totalPages) : '');
  }
  renderTenderPagination(totalPages);
}

function renderTenderPagination(totalPages){
  var el = document.getElementById('tender-pagination');
  if (!el) return;
  if (totalPages <= 1) { el.innerHTML = ''; return; }
  var pages = [];
  var maxButtons = 7;
  if (totalPages <= maxButtons) {
    for (var i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    var from = Math.max(2, tenderCurrentPage - 2), to = Math.min(totalPages - 1, tenderCurrentPage + 2);
    if (from > 2) pages.push('...');
    for (var i = from; i <= to; i++) pages.push(i);
    if (to < totalPages - 1) pages.push('...');
    pages.push(totalPages);
  }
  var html = '<button type="button" class="page-btn" data-page="prev"' + (tenderCurrentPage === 1 ? ' disabled' : '') + '>\u2190 Previous</button>';
  pages.forEach(function(p){
    html += (p === '...')
      ? '<span class="page-ellipsis">\u2026</span>'
      : '<button type="button" class="page-btn' + (p === tenderCurrentPage ? ' page-btn-active' : '') + '" data-page="' + p + '">' + p + '</button>';
  });
  html += '<button type="button" class="page-btn" data-page="next"' + (tenderCurrentPage === totalPages ? ' disabled' : '') + '>Next \u2192</button>';
  el.innerHTML = html;
  el.querySelectorAll('.page-btn').forEach(function(btn){
    btn.addEventListener('click', function(){
      if (btn.disabled) return;
      var p = btn.getAttribute('data-page');
      if (p === 'prev') tenderCurrentPage = Math.max(1, tenderCurrentPage - 1);
      else if (p === 'next') tenderCurrentPage = Math.min(totalPages, tenderCurrentPage + 1);
      else tenderCurrentPage = parseInt(p, 10);
      renderTenderPage();
      var grid = document.getElementById('tender-grid');
      if (grid) grid.scrollIntoView({behavior: 'smooth', block: 'start'});
    });
  });
}

function checkFilterValue(key, value){
  if (!value) return;
  var group = document.querySelector('.filter-group[data-filter-key="' + key + '"]');
  if (!group) return;
  var cb = group.querySelector('input[type=checkbox][value="' + CSS.escape(value) + '"]');
  if (cb) { cb.checked = true; revealFilterOption(cb); }
}

function revealFilterOption(cb){
  // a pre-checked box (from a URL param) might be one of the 'See More +' options - make sure
  // it's actually visible, not sitting hidden behind the collapsed extra list
  var label = cb.closest('.filter-checkbox');
  if (label && label.classList.contains('filter-option-extra')) {
    var group = label.closest('.filter-group');
    var btn = group ? group.querySelector('.filter-see-more') : null;
    if (btn && !btn.classList.contains('filter-see-more-expanded')) btn.click();
  }
}

function initFilterSearchBoxes(){
  // The "Type to search..." box that sits above a long filter list (Country, Procuring Agency, etc.)
  // - filters the checkbox options themselves (not the opportunities), so a long list doesn't need
  // scrolling or "See More" to find one entry. Same live-filter approach as the Explore page's chip search.
  document.querySelectorAll('.filter-search-box').forEach(function(input){
    var group = input.closest('.filter-group');
    if (!group) return;
    var rows = Array.prototype.slice.call(group.querySelectorAll('.filter-checkbox'));
    var seeMore = group.querySelector('.filter-see-more');
    function render(){
      var q = input.value.toLowerCase().trim();
      rows.forEach(function(row){
        var label = row.getAttribute('data-filter-label') || '';
        var isExtra = row.classList.contains('filter-option-extra')
          && !(seeMore && seeMore.classList.contains('filter-see-more-expanded'));
        var match = q ? label.indexOf(q) !== -1 : !isExtra;
        row.style.display = match ? 'flex' : 'none';
      });
      if (seeMore) seeMore.style.display = q ? 'none' : '';
    }
    input.addEventListener('input', render);
  });
}

function initFilterSidebar(){
  document.querySelectorAll('.filter-group').forEach(function(group){
    group.querySelectorAll('input[type=checkbox]').forEach(function(cb){
      cb.addEventListener('change', applyFilters);
    });
    var seeMore = group.querySelector('.filter-see-more');
    if (seeMore) seeMore.addEventListener('click', function(){
      var expanded = seeMore.classList.toggle('filter-see-more-expanded');
      group.querySelectorAll('.filter-option-extra').forEach(function(el){
        el.style.display = expanded ? 'flex' : 'none';
      });
      seeMore.textContent = expanded
        ? seeMore.getAttribute('data-less-label')
        : seeMore.getAttribute('data-more-label');
      if (!expanded) {
        // collapsing: if any now-hidden option was checked, keep the filter active but bring the
        // view back to the top of this group so the user isn't left looking at blank space
        group.scrollIntoView({ block: 'nearest' });
      }
    });
    var head = group.querySelector('.filter-group-head');
    if (head) head.addEventListener('click', function(){ group.classList.toggle('filter-group-collapsed'); });
  });
  var clearAll = document.getElementById('sidebar-clear-all');
  if (clearAll) clearAll.addEventListener('click', function(e){
    e.preventDefault();
    document.querySelectorAll('.filter-group input[type=checkbox]').forEach(function(cb){ cb.checked = false; });
    var search = document.getElementById('tender-search');
    if (search) search.value = '';
    ['tender-published-from', 'tender-published-to', 'tender-deadline-from', 'tender-deadline-to'].forEach(function(id){
      var el = document.getElementById(id);
      if (el) el.value = '';
    });
    applyFilters();
  });
}

function initTenderFilters(){
  var search = document.getElementById('tender-search');
  if (search) search.addEventListener('input', applyFilters);
  initFilterSidebar();
  initFilterSearchBoxes();
  ['tender-published-from', 'tender-published-to', 'tender-deadline-from', 'tender-deadline-to'].forEach(function(id){
    var el = document.getElementById(id);
    if (el) el.addEventListener('change', applyFilters);
  });
  try {
    var params = new URLSearchParams(window.location.search);
    if (params.get('country')) checkFilterValue('country', params.get('country'));
    if (params.get('sector')) checkFilterValue('sector', params.get('sector'));
    if (params.get('type')) checkFilterValue('opptype', params.get('type'));
    if (params.get('agency')) checkFilterValue('agency', params.get('agency'));
    if (params.get('platform')) checkFilterValue('platform', params.get('platform'));
    if (params.get('q') && search) search.value = params.get('q');
    ['published_from', 'published_to', 'deadline_from', 'deadline_to'].forEach(function(name){
      var el = document.getElementById('tender-' + name.replace('_', '-'));
      if (el && params.get(name)) el.value = params.get(name);
    });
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
  document.getElementById('opp-modal-platform').textContent = t.platform || 'Not specified';
  document.getElementById('opp-modal-published').textContent = t.published_fmt || 'Not specified';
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

function initFileDropZones(){
  document.querySelectorAll('.file-drop').forEach(function(zone){
    var input = zone.querySelector('.file-drop-input');
    var list = zone.querySelector('.file-drop-list');
    if (!input) return;
    function renderList(){
      list.innerHTML = '';
      Array.prototype.forEach.call(input.files, function(f){
        var d = document.createElement('div');
        d.textContent = f.name;
        list.appendChild(d);
      });
    }
    input.addEventListener('change', renderList);
    zone.addEventListener('dragover', function(e){ e.preventDefault(); zone.classList.add('file-drop-dragover'); });
    zone.addEventListener('dragleave', function(){ zone.classList.remove('file-drop-dragover'); });
    zone.addEventListener('drop', function(e){
      e.preventDefault();
      zone.classList.remove('file-drop-dragover');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        input.files = e.dataTransfer.files;
        renderList();
      }
    });
  });
}

/* ---- supplier accounts (Supabase) - gates the opportunity modal's "View further information" link
   behind a verified account. Does nothing at all if SUPABASE_URL/SUPABASE_ANON_KEY aren't set (see
   the config block near the top of lbdb.py) - the site behaves exactly as before in that case. ---- */
var sbClient = null;
var sbLoggedIn = false;

function initSupabaseAuth(){
  if (!(window.SUPABASE_URL && window.SUPABASE_ANON_KEY && window.supabase)) return;
  sbClient = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);

  sbClient.auth.getSession().then(function(res){
    sbLoggedIn = !!(res && res.data && res.data.session);
    maybeResumePendingOpportunity();
  });
  sbClient.auth.onAuthStateChange(function(event, session){
    sbLoggedIn = !!session;
    if (event === 'SIGNED_IN') maybeResumePendingOpportunity();
  });

  var link = document.getElementById('opp-modal-link');
  if (link) {
    link.addEventListener('click', function(e){
      if (sbLoggedIn) return;
      e.preventDefault();
      var titleEl = document.getElementById('opp-modal-title');
      try {
        localStorage.setItem('beglobal_pending_url', link.href);
        localStorage.setItem('beglobal_pending_title', titleEl ? titleEl.textContent : '');
      } catch (err) {}
      closeOppModal();
      openAuthModal();
    });
  }
  initAuthModalControls();
  initRegisterPageForm();
  initSubmitPageForm();
  initDemoPageForm();
  initBidSupportPageForm();
}

function initContactMessageForm(formId, errId, btnId, sentId, requestType, submittingLabel, defaultLabel){
  // Shared handler for the "Contact Us" and "Request Bid Support" pages - both save straight to
  // Supabase (table "contact_messages", no sign-up step), same pattern as the requirement form above.
  // run_supabase_contact_messages() in lbdb.py pulls these into the "CONTACT MESSAGES" sheet.
  var form = document.getElementById(formId);
  if (!form) return;
  form.addEventListener('submit', function(e){
    e.preventDefault();
    var errEl = document.getElementById(errId);
    var btn = document.getElementById(btnId);
    errEl.textContent = '';
    var fd = new FormData(form);
    var name = fd.get('name');
    var email = fd.get('email');
    if (!name || !email) return;

    btn.disabled = true;
    btn.textContent = submittingLabel;

    sbClient.from('contact_messages').insert({
      request_type: requestType,
      name: name,
      email: email,
      company: fd.get('company') || null,
      message: fd.get('message') || null
    }).then(function(res){
      btn.disabled = false;
      btn.textContent = defaultLabel;
      if (res && res.error) { errEl.textContent = res.error.message || 'Something went wrong - please try again.'; return; }
      form.style.display = 'none';
      var sent = document.getElementById(sentId);
      if (sent) sent.style.display = '';
    }).catch(function(err){
      btn.disabled = false;
      btn.textContent = defaultLabel;
      errEl.textContent = (err && err.message) || 'Something went wrong - please try again.';
    });
  });
}

function initDemoPageForm(){
  initContactMessageForm('demo-page-form', 'demo-page-error', 'demo-page-submit', 'demo-page-sent',
    'General', 'Sending...', 'Send Message');
}

function initBidSupportPageForm(){
  initContactMessageForm('bidsupport-page-form', 'bidsupport-page-error', 'bidsupport-page-submit', 'bidsupport-page-sent',
    'Bid Support', 'Sending...', 'Send Request');
}

function initRegisterPageForm(){
  // The main "Register as a Supplier" page's own form (separate page from the opportunity-detail
  // gate's modal, but the same Supabase sign-up call and the same suppliers table underneath).
  var form = document.getElementById('register-page-form');
  if (!form) return;
  form.addEventListener('submit', function(e){
    e.preventDefault();
    var errEl = document.getElementById('register-page-error');
    var btn = document.getElementById('register-page-submit');
    errEl.textContent = '';
    var fd = new FormData(form);
    var email = fd.get('email');
    if (!email) return;
    var country = (document.getElementById('field-regpage-country') || {}).value || '';
    var btype = (document.getElementById('field-regpage-btype') || {}).value || '';
    var sector = (document.getElementById('field-regpage-sector') || {}).value || '';
    if (!country) {
      errEl.textContent = 'Please choose your country.';
      return;
    }
    var meta = { country: country, business_type: btype, sector: sector };
    ['company_name', 'contact_person', 'phone', 'address', 'products', 'years_in_business',
     'annual_turnover', 'employees', 'website', 'coverage', 'certifications', 'key_clients',
     'past_projects', 'preferred_opp_type'].forEach(function(k){ meta[k] = fd.get(k) || ''; });
    meta.consent = !!fd.get('consent');
    btn.disabled = true;
    btn.textContent = 'Sending...';

    // Uploaded before the account even exists (signInWithOtp only sends the magic link - the account
    // isn't created/confirmed yet), so this goes to Storage directly with the anon key, the same way
    // the "Submit a Requirement" form's attachments do. The path/name are passed through as metadata and
    // picked up by run_supabase_suppliers() once the supplier clicks their confirmation email.
    var fileInput = document.getElementById('register-page-file-input');
    var files = (fileInput && fileInput.files) ? Array.prototype.slice.call(fileInput.files) : [];
    function uploadOne(file){
      var path = Date.now() + '_' + Math.random().toString(36).slice(2) + '_' + file.name;
      return sbClient.storage.from(window.SUPPLIER_DOCS_BUCKET).upload(path, file).then(function(res){
        if (res.error) throw res.error;
        return { path: path, name: file.name };
      });
    }

    Promise.all(files.map(uploadOne)).then(function(uploaded){
      meta.document_paths = uploaded.length ? uploaded.map(function(u){ return u.path; }).join(', ') : '';
      meta.document_names = uploaded.length ? uploaded.map(function(u){ return u.name; }).join(', ') : '';
      return sbClient.auth.signInWithOtp({
        email: email,
        options: { data: meta, emailRedirectTo: window.location.href, shouldCreateUser: true }
      });
    }).then(function(res){
      btn.disabled = false;
      btn.textContent = 'Submit Registration';
      if (res.error) { errEl.textContent = res.error.message || 'Something went wrong - please try again.'; return; }
      form.style.display = 'none';
      var sent = document.getElementById('register-page-sent');
      if (sent) {
        sent.style.display = '';
        var emailEl = document.getElementById('register-page-sent-email');
        if (emailEl) emailEl.textContent = email;
      }
    }).catch(function(err){
      btn.disabled = false;
      btn.textContent = 'Submit Registration';
      errEl.textContent = (err && err.message) || 'Something went wrong uploading your document(s) - please try again.';
    });
  });
}

function initSubmitPageForm(){
  // The main "Submit a Requirement" page's own form, saved straight to Supabase (table "requirements") -
  // no sign-up/email step needed here, unlike the supplier form above, since a buyer only submits once
  // and your team reviews it by hand (run_supabase_requirements() in lbdb.py pulls these into sheet 2).
  var form = document.getElementById('submit-page-form');
  if (!form) return;
  form.addEventListener('submit', function(e){
    e.preventDefault();
    var errEl = document.getElementById('submit-page-error');
    var btn = document.getElementById('submit-page-submit');
    errEl.textContent = '';
    var fd = new FormData(form);
    var orgName = fd.get('organization_name');
    var email = fd.get('contact_email');
    if (!orgName || !email) return;
    var country = (document.getElementById('field-submitpage-country') || {}).value || '';
    var sector = (document.getElementById('field-submitpage-sector') || {}).value || '';
    var fileInput = document.getElementById('submit-page-file-input');
    var files = (fileInput && fileInput.files) ? Array.prototype.slice.call(fileInput.files) : [];

    btn.disabled = true;
    btn.textContent = 'Sending...';

    function uploadOne(file){
      var path = Date.now() + '_' + Math.random().toString(36).slice(2) + '_' + file.name;
      return sbClient.storage.from(window.REQUIREMENTS_BUCKET).upload(path, file).then(function(res){
        if (res.error) throw res.error;
        return { path: path, name: file.name };
      });
    }

    Promise.all(files.map(uploadOne)).then(function(uploaded){
      return sbClient.from('requirements').insert({
        organization_name: orgName,
        contact_email: email,
        tender_title: fd.get('tender_title') || null,
        description: fd.get('description') || null,
        country: country || null,
        sector: sector || null,
        deadline: fd.get('deadline') || null,
        source_link: fd.get('source_link') || null,
        attachments: uploaded.length ? uploaded.map(function(u){ return u.path; }).join(', ') : null,
        attachment_names: uploaded.length ? uploaded.map(function(u){ return u.name; }).join(', ') : null
      });
    }).then(function(res){
      btn.disabled = false;
      btn.textContent = 'Submit for Review';
      if (res && res.error) { errEl.textContent = res.error.message || 'Something went wrong - please try again.'; return; }
      form.style.display = 'none';
      var sent = document.getElementById('submit-page-sent');
      if (sent) sent.style.display = '';
    }).catch(function(err){
      btn.disabled = false;
      btn.textContent = 'Submit for Review';
      errEl.textContent = (err && err.message) || 'Something went wrong uploading your file(s) - please try again.';
    });
  });
}

function openAuthModal(){
  var overlay = document.getElementById('auth-modal-overlay');
  if (!overlay) return;
  showAuthPane('register');
  overlay.classList.add('opp-modal-open');
  document.body.style.overflow = 'hidden';
}

function closeAuthModal(){
  var overlay = document.getElementById('auth-modal-overlay');
  if (!overlay) return;
  overlay.classList.remove('opp-modal-open');
  document.body.style.overflow = '';
}

function showAuthPane(name){
  ['register', 'login', 'sent'].forEach(function(p){
    var el = document.getElementById('auth-pane-' + p);
    if (el) el.style.display = (p === name) ? '' : 'none';
  });
}

function initAuthModalControls(){
  var overlay = document.getElementById('auth-modal-overlay');
  if (!overlay) return;
  overlay.addEventListener('click', function(e){ if (e.target === overlay) closeAuthModal(); });
  var closeBtn = document.getElementById('auth-modal-close');
  if (closeBtn) closeBtn.addEventListener('click', closeAuthModal);
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') closeAuthModal(); });

  var showLogin = document.getElementById('auth-show-login');
  if (showLogin) showLogin.addEventListener('click', function(e){ e.preventDefault(); showAuthPane('login'); });
  var showRegister = document.getElementById('auth-show-register');
  if (showRegister) showRegister.addEventListener('click', function(e){ e.preventDefault(); showAuthPane('register'); });

  var regForm = document.getElementById('auth-register-form');
  if (regForm) regForm.addEventListener('submit', function(e){
    e.preventDefault();
    var errEl = document.getElementById('auth-register-error');
    var btn = document.getElementById('auth-register-submit');
    errEl.textContent = '';
    var fd = new FormData(regForm);
    var email = fd.get('email');
    if (!email) return;
    var country = (document.getElementById('field-auth-country') || {}).value || '';
    var btype = (document.getElementById('field-auth-btype') || {}).value || '';
    var sector = (document.getElementById('field-auth-sector') || {}).value || '';
    if (!country) {
      errEl.textContent = 'Please choose your country.';
      return;
    }
    var meta = { country: country, business_type: btype, sector: sector };
    ['company_name', 'contact_person', 'phone', 'address', 'products', 'years_in_business',
     'annual_turnover', 'employees', 'website', 'coverage', 'certifications', 'key_clients',
     'past_projects', 'preferred_opp_type'].forEach(function(k){ meta[k] = fd.get(k) || ''; });
    meta.consent = !!fd.get('consent');
    btn.disabled = true;
    btn.textContent = 'Sending...';
    sbClient.auth.signInWithOtp({
      email: email,
      options: { data: meta, emailRedirectTo: window.location.href, shouldCreateUser: true }
    }).then(function(res){
      btn.disabled = false;
      btn.textContent = 'Create account & continue';
      if (res.error) { errEl.textContent = res.error.message || 'Something went wrong - please try again.'; return; }
      document.getElementById('auth-sent-email').textContent = email;
      showAuthPane('sent');
    });
  });

  var loginForm = document.getElementById('auth-login-form');
  if (loginForm) loginForm.addEventListener('submit', function(e){
    e.preventDefault();
    var errEl = document.getElementById('auth-login-error');
    errEl.textContent = '';
    var fd = new FormData(loginForm);
    var email = fd.get('email');
    if (!email) return;
    sbClient.auth.signInWithOtp({
      email: email,
      options: { emailRedirectTo: window.location.href, shouldCreateUser: true }
    }).then(function(res){
      if (res.error) { errEl.textContent = res.error.message || 'Something went wrong - please try again.'; return; }
      document.getElementById('auth-sent-email').textContent = email;
      showAuthPane('sent');
    });
  });
}

function maybeResumePendingOpportunity(){
  if (!sbLoggedIn) return;
  var url, title;
  try {
    url = localStorage.getItem('beglobal_pending_url');
    title = localStorage.getItem('beglobal_pending_title');
  } catch (err) { return; }
  if (!url) return;
  try {
    localStorage.removeItem('beglobal_pending_url');
    localStorage.removeItem('beglobal_pending_title');
  } catch (err) {}
  var b = document.createElement('div');
  b.className = 'resume-banner';
  var strong = document.createElement('strong');
  strong.textContent = title || 'the opportunity';
  var span = document.createElement('span');
  span.textContent = "You're verified! Continue to ";
  span.appendChild(strong);
  span.appendChild(document.createTextNode(': '));
  var a = document.createElement('a');
  a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.className = 'btn btn-primary';
  a.textContent = 'Open it \u2192';
  b.appendChild(span);
  b.appendChild(a);
  document.body.appendChild(b);
}

function initExploreChipSearch(){
  document.querySelectorAll('.explore-search').forEach(function(input){
    var key = input.getAttribute('data-section');
    var box = document.getElementById('explore-chips-' + key);
    var empty = document.getElementById('explore-empty-' + key);
    var emptyQ = empty ? empty.querySelector('.explore-empty-q') : null;
    var emptyLink = document.getElementById('explore-empty-link-' + key);
    if (!box) return;
    var chips = Array.prototype.slice.call(box.querySelectorAll('.explore-chip'));
    function render(){
      var q = input.value.toLowerCase().trim();
      var shown = 0;
      chips.forEach(function(c){
        var label = c.getAttribute('data-chip-label') || '';
        var isExtra = c.classList.contains('chip-extra') && !c.classList.contains('chip-extra-shown');
        var match = q ? label.indexOf(q) !== -1 : !isExtra;
        // explicit value, not '' - clearing the inline style would just fall back to the
        // .chip-extra{display:none} stylesheet rule instead of actually showing the chip
        c.style.display = match ? 'inline-flex' : 'none';
        if (match) shown++;
      });
      if (empty) empty.classList.toggle('explore-empty-visible', q !== '' && shown === 0);
      if (emptyQ) emptyQ.textContent = input.value.trim();
      if (emptyLink) emptyLink.href = 'tenders.html?q=' + encodeURIComponent(input.value.trim());
    }
    input.addEventListener('input', render);
    render();
  });
  document.querySelectorAll('.chip-show-all').forEach(function(btn){
    btn.addEventListener('click', function(){
      var key = btn.getAttribute('data-section');
      var box = document.getElementById('explore-chips-' + key);
      if (box) box.querySelectorAll('.chip-extra').forEach(function(c){ c.classList.add('chip-extra-shown'); c.style.display = 'inline-flex'; });
      btn.style.display = 'none';
    });
  });
}

function initExploreDateForm(){
  var form = document.getElementById('explore-date-form');
  if (!form) return;
  form.addEventListener('submit', function(e){
    e.preventDefault();
    var params = new URLSearchParams();
    ['published_from', 'published_to', 'deadline_from', 'deadline_to'].forEach(function(name){
      var el = form.querySelector('[name="' + name + '"]');
      if (el && el.value) params.set(name, el.value);
    });
    window.location.href = 'tenders.html' + (params.toString() ? ('?' + params.toString()) : '');
  });
}

function init(){ initCustomSelects(); initTenderFilters(); initOppModal(); initFileDropZones(); initSupabaseAuth(); initExploreChipSearch(); initExploreDateForm(); initAgencyTicker(); }

function initAgencyTicker(){
  // Each entry is [rawAgencyName, displayLabel, count] - clicking one jumps to that agency's live
  // opportunities (tenders.html?agency=... is already picked up by checkFilterValue() on page load).
  var track = document.getElementById('agency-ticker-track');
  var data = window.BEGLOBAL_AGENCY_TICKER;
  if (!track || !data || !data.length) return;
  var span = document.createElement('span');
  var items = data.map(function(d){
    span.textContent = d[1] + ' (' + Number(d[2]).toLocaleString() + ')';
    var href = 'tenders.html?agency=' + encodeURIComponent(d[0]);
    return '<a class="agency-ticker-item" href="' + href + '">' + span.innerHTML + '</a>';
  }).join('');
  // Duplicated once back-to-back so the continuous -50% translateX loop has no visible seam.
  track.innerHTML = items + items;
  // Pace the scroll by the actual content width so it reads at one steady, legible speed no
  // matter how many agencies are listed - a fixed duration would race by once there are hundreds.
  var halfWidth = track.scrollWidth / 2;
  var PIXELS_PER_SECOND = 28;   // slow, easy-to-read pace
  track.style.animationDuration = Math.max(30, halfWidth / PIXELS_PER_SECOND) + 's';
}
if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
