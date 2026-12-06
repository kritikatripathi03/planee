/**
 * Planee — Main App Controller (Botanical Minimal Planner)
 * Controls auth lifecycle, dashboard widgets, calendar navigation,
 * Board/List/Timeline views, modals, shortcuts, and theme persistence.
 */

document.addEventListener('DOMContentLoaded', () => {

  /* =========================================================================
   * Auth State Lifecycle
   * ====================================================================== */
  const isFileProtocol = window.location.protocol === 'file:';
  const fileWarning = document.getElementById('file-protocol-warning');
  if (isFileProtocol && fileWarning) {
    fileWarning.style.display = 'flex';
  }

  const isGuestActive = localStorage.getItem('planee_guest_active') === 'true';

  window.firebaseAuth.onAuthStateChanged(async (user) => {
    if (user) {
      localStorage.removeItem('planee_guest_active');
      await bootApp(user);
    } else if (isGuestActive) {
      await bootApp(getGuestUser());
    } else {
      showLoginScreen();
    }
  });

  function getGuestUser() {
    return {
      uid: 'guest_pilot',
      displayName: 'Planner Guest',
      email: 'guest@planee.local',
      photoURL: 'https://ui-avatars.com/api/?name=Planee&background=52745B&color=fff',
      isGuest: true
    };
  }

  /* =========================================================================
   * Login / Session Screen
   * ====================================================================== */
  function showLoginScreen() {
    document.getElementById('login-screen').style.display = 'flex';
    document.getElementById('app-screen').style.display   = 'none';
  }

  function hideLoginScreen() {
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('app-screen').style.display   = 'flex';
  }

  document.getElementById('guest-signin-btn').addEventListener('click', async () => {
    localStorage.setItem('planee_guest_active', 'true');
    await bootApp(getGuestUser());
  });

  document.getElementById('google-signin-btn').addEventListener('click', async () => {
    const btn = document.getElementById('google-signin-btn');
    const errEl = document.getElementById('login-error');

    if (window.location.protocol === 'file:') {
      errEl.innerHTML = 'Google OAuth cannot run under <code>file://</code>. Run <b>npm start</b> in terminal, then open <b>http://localhost:8080</b> — or click <b>Continue as Guest</b> for instant access.';
      return;
    }

    btn.disabled = true;
    btn.innerHTML = '<span>Signing in...</span>';
    try {
      await window.firebaseAuth.signInWithPopup(window.googleProvider);
    } catch (err) {
      btn.disabled = false;
      btn.innerHTML = '<img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" class="google-icon" alt="Google"> <span>Continue with Google</span>';
      errEl.textContent = 'Sign-in failed: ' + err.message;
    }
  });

  /* =========================================================================
   * Application State
   * ====================================================================== */
  const nowDate = new Date();
  const state = {
    user: null,
    view: 'all',
    category: 'all',
    status: 'all',
    priority: 'all',
    sort: 'dueDateAsc',
    search: '',
    displayMode: 'kanban',
    modalSubtasks: [],
    calendarYear: nowDate.getFullYear(),
    calendarMonth: nowDate.getMonth(),
    selectedCalendarDate: '',
    filterWorkspaceByDate: false
  };
  let listenersRegistered = false;

  /* =========================================================================
   * Boot Application Workspace
   * ====================================================================== */
  async function bootApp(user) {
    state.user = user;
    hideLoginScreen();

    // User Avatar & Info
    const avatar = document.getElementById('user-avatar');
    const userName = document.getElementById('user-name');
    const userEmail = document.getElementById('user-email');
    const displayName = user.displayName || (user.email ? user.email.split('@')[0] : 'Planner');
    if (avatar) avatar.src = user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=52745B&color=fff`;
    if (userName) userName.textContent = displayName;
    if (userEmail) userEmail.textContent = user.email || 'guest@planee.local';

    // Loading overlay
    const overlay = document.getElementById('loading-overlay');
    const mainContent = document.getElementById('main-content');
    overlay.style.display = 'flex';
    mainContent.style.display = 'none';

    try {
      await window.store.init(user.uid);
    } catch (err) {
      overlay.innerHTML = `
        <div style="text-align:center; color:var(--accent-red); padding:24px;">
          <p style="font-size:15px; font-weight:600;">Unable to connect to database</p>
          <p style="margin-top:6px; color:var(--text-secondary); font-size:13px;">${window.ui.escapeHTML(err.message)}</p>
          <button onclick="window.firebaseAuth.signOut()" class="btn btn-outline btn-sm" style="margin-top:14px;">Sign out</button>
        </div>`;
      return;
    }

    overlay.style.display = 'none';
    mainContent.style.display = 'flex';

    // Real-time listener
    window.store.onDataChange(() => refreshView());

    // Initialize environment
    const todayIso = window.store.getDateOffset(0);
    state.selectedCalendarDate = todayIso;
    document.getElementById('quick-add-date').value = todayIso;

    setupTheme();
    setupEventListeners();
    updateHeaderTitles();
    refreshView();
  }

  /* =========================================================================
   * Sign Out
   * ====================================================================== */
  document.getElementById('signout-btn').addEventListener('click', async () => {
    document.getElementById('user-dropdown')?.classList.remove('open');
    document.getElementById('user-avatar-btn')?.classList.remove('active');
    document.getElementById('user-avatar-btn')?.setAttribute('aria-expanded', 'false');
    localStorage.removeItem('planee_guest_active');
    window.store._unsubscribeTasks?.();
    window.store._unsubscribeCats?.();
    window.store.tasks = [];
    window.store.categories = [];
    window.store._changeListeners = [];
    try {
      await window.firebaseAuth.signOut();
    } catch (e) {
      // ignore
    }
    showLoginScreen();
  });

  /* =========================================================================
   * In-App Confirmation Dialog (replaces browser confirm())
   * ====================================================================== */
  let activeConfirmResolve = null;

  function showConfirmModal({
    title = 'Confirm Action',
    message = 'Are you sure?',
    confirmText = 'Delete',
    variant = 'danger'
  } = {}) {
    const modal = document.getElementById('confirm-modal');
    const titleEl = document.getElementById('confirm-modal-title');
    const msgEl = document.getElementById('confirm-modal-message');
    const okBtn = document.getElementById('confirm-ok-btn');
    const cancelBtn = document.getElementById('confirm-cancel-btn');

    if (!modal || !okBtn || !cancelBtn) {
      return Promise.resolve(false);
    }

    if (activeConfirmResolve) {
      activeConfirmResolve(false);
      activeConfirmResolve = null;
    }

    titleEl.textContent = title;
    msgEl.textContent = message;
    okBtn.textContent = confirmText;
    okBtn.className = `btn ${variant === 'primary' ? 'btn-primary' : 'btn-danger'}`;
    modal.style.display = 'flex';
    okBtn.focus();

    return new Promise((resolve) => {
      activeConfirmResolve = resolve;
    });
  }

  function resolveConfirmModal(result) {
    const modal = document.getElementById('confirm-modal');
    if (modal) modal.style.display = 'none';
    if (activeConfirmResolve) {
      const resolve = activeConfirmResolve;
      activeConfirmResolve = null;
      resolve(result);
    }
  }

  /* =========================================================================
   * Sync Wrapper
   * ====================================================================== */
  async function withSync(fn) {
    try {
      await fn();
    } catch (err) {
      window.ui.showToast('Sync error: ' + err.message, 'error', '!');
      console.error(err);
    }
  }

  /* =========================================================================
   * View Rendering Controller
   * ====================================================================== */
  function refreshView() {
    const stats = window.store.getStatistics();
    const allTasks = window.store.getTasks();

    // Update Welcome Hero, Overview Stats, Sidebar, Calendar, and Schedule
    window.ui.renderWelcomeHero(state.user, stats, allTasks);
    window.ui.renderOverviewCards(stats, state);
    window.ui.renderProductivityWidget(stats);
    window.ui.populateCategorySelects(state.category !== 'all' ? state.category : 'office');
    window.ui.renderCategoryList(state.category, (catId) => {
      state.category = state.category === catId ? 'all' : catId;
      updateHeaderTitles();
      refreshView();
    });

    window.ui.renderCalendar(
      state.calendarYear,
      state.calendarMonth,
      state.selectedCalendarDate,
      allTasks,
      (clickedIso) => handleCalendarDateClick(clickedIso)
    );
    window.ui.renderDailySchedule(state.selectedCalendarDate, allTasks);

    // Filter Workspace Tasks (Board / List / Timeline)
    let tasks = window.store.getFilteredTasks({
      view: state.view,
      category: state.category,
      status: state.status,
      priority: state.priority,
      search: state.search,
      sort: state.sort
    });

    const dateChip = document.getElementById('calendar-filter-chip');
    const dateChipLabel = document.getElementById('calendar-filter-label');
    if (state.filterWorkspaceByDate && state.selectedCalendarDate) {
      tasks = tasks.filter(t => t.dueDate === state.selectedCalendarDate);
      if (dateChip && dateChipLabel) {
        dateChip.style.display = 'inline-flex';
        dateChipLabel.textContent = `Date: ${window.ui.formatReadableDate(state.selectedCalendarDate)}`;
      }
    } else if (dateChip) {
      dateChip.style.display = 'none';
    }

    const viewList = document.getElementById('view-list');
    const viewKanban = document.getElementById('view-kanban');
    const viewAgenda = document.getElementById('view-agenda');
    const emptyState = document.getElementById('empty-state');

    if (tasks.length === 0) {
      emptyState.style.display = 'flex';
      viewList.style.display = viewKanban.style.display = viewAgenda.style.display = 'none';
    } else {
      emptyState.style.display = 'none';
      viewList.style.display = state.displayMode === 'list' ? 'block' : 'none';
      viewKanban.style.display = state.displayMode === 'kanban' ? 'block' : 'none';
      viewAgenda.style.display = state.displayMode === 'agenda' ? 'block' : 'none';
      if (state.displayMode === 'list') window.ui.renderListView(tasks, state.view);
      else if (state.displayMode === 'kanban') window.ui.renderKanbanView(tasks);
      else window.ui.renderAgendaView(tasks);
    }
  }

  function handleCalendarDateClick(clickedIso) {
    // Toggle workspace date filter if clicking the already-selected date, otherwise focus date schedule + sync quick-add
    if (state.selectedCalendarDate === clickedIso) {
      state.filterWorkspaceByDate = !state.filterWorkspaceByDate;
    } else {
      state.selectedCalendarDate = clickedIso;
      state.filterWorkspaceByDate = false;
    }

    const [y, m] = clickedIso.split('-').map(Number);
    if (y && m) {
      state.calendarYear = y;
      state.calendarMonth = m - 1;
    }

    const quickDateInput = document.getElementById('quick-add-date');
    if (quickDateInput) {
      quickDateInput.value = clickedIso;
      syncQuickDatePresets(clickedIso);
    }

    refreshView();
  }

  function syncQuickDatePresets(isoDate) {
    document.querySelectorAll('.quick-preset-btn').forEach(btn => {
      const offset = parseInt(btn.getAttribute('data-offset'), 10) || 0;
      btn.classList.toggle('active', window.store.getDateOffset(offset) === isoDate);
    });
  }

  function selectPlannerView(viewName, statusFilter = 'all') {
    state.view = viewName;
    state.status = statusFilter;
    state.category = 'all';
    state.filterWorkspaceByDate = false;

    document.querySelectorAll('.sidebar-nav .nav-item').forEach(i => {
      i.classList.toggle('active', i.getAttribute('data-view') === viewName);
    });
    document.querySelectorAll('#status-filters .pill').forEach(p => {
      p.classList.toggle('active', p.getAttribute('data-status') === statusFilter);
    });
    updateHeaderTitles();
    refreshView();
  }

  function updateHeaderTitles() {
    const titleEl = document.getElementById('current-view-title');
    const subEl = document.getElementById('current-view-subtitle');
    if (!titleEl) return;
    if (state.category !== 'all') {
      const cat = window.store.getCategoryById(state.category);
      titleEl.innerHTML = `<span class="view-title-cat-icon">${window.ui.renderIcon(cat.icon)}</span> ${window.ui.escapeHTML(cat.name)}`;
      subEl.textContent = `Filtered by ${cat.name}`;
      return;
    }
    const map = {
      all:       ['All Tasks',  'Everything across your planner'],
      today:     ['Today',      'Tasks scheduled for today'],
      upcoming:  ['Upcoming',   'Scheduled ahead'],
      overdue:   ['Overdue',    'Tasks past their due date'],
      completed: ['Completed',  'Finished tasks archive'],
    };
    const [title, sub] = map[state.view] || map.all;
    titleEl.textContent = title;
    subEl.textContent = sub;
  }

  /* =========================================================================
   * Event Listeners Registration
   * ====================================================================== */
  function setupEventListeners() {
    if (listenersRegistered) return;
    listenersRegistered = true;

    // Quick Add Form & Date Presets
    const quickDateInput = document.getElementById('quick-add-date');

    document.querySelectorAll('.quick-preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const offset = parseInt(btn.getAttribute('data-offset'), 10) || 0;
        const iso = window.store.getDateOffset(offset);
        if (quickDateInput) quickDateInput.value = iso;
        syncQuickDatePresets(iso);
      });
    });

    quickDateInput?.addEventListener('change', () => {
      syncQuickDatePresets(quickDateInput.value);
    });

    document.getElementById('quick-add-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const inputEl = document.getElementById('quick-add-input');
      const title = inputEl.value.trim();
      if (!title) return;
      await withSync(async () => {
        const catId = document.getElementById('quick-add-category').value || 'office';
        const dueDate = quickDateInput.value || window.store.getDateOffset(0);
        await window.store.addTask({
          title,
          categoryId: catId,
          priority: document.getElementById('quick-add-priority').value || 'medium',
          dueDate
        });
        inputEl.value = '';
        state.selectedCalendarDate = dueDate;
        window.ui.showToast(`Added to ${window.store.getCategoryById(catId).name}`, 'info', '+');
      });
    });

    // Overview Stat Cards (1-click filters)
    document.querySelectorAll('.overview-stat-card').forEach(card => {
      card.addEventListener('click', () => {
        const filter = card.getAttribute('data-stat-filter');
        if (filter === 'all') selectPlannerView('all', 'all');
        if (filter === 'completed') selectPlannerView('completed', 'all');
        if (filter === 'active') selectPlannerView('all', 'active');
        if (filter === 'overdue') selectPlannerView('overdue', 'all');
      });
    });

    // Welcome "View today" button
    document.getElementById('up-next-today-btn')?.addEventListener('click', () => {
      selectPlannerView('today', 'all');
    });

    // Calendar Month Navigation
    document.getElementById('cal-prev-btn')?.addEventListener('click', () => {
      state.calendarMonth -= 1;
      if (state.calendarMonth < 0) {
        state.calendarMonth = 11;
        state.calendarYear -= 1;
      }
      refreshView();
    });

    document.getElementById('cal-next-btn')?.addEventListener('click', () => {
      state.calendarMonth += 1;
      if (state.calendarMonth > 11) {
        state.calendarMonth = 0;
        state.calendarYear += 1;
      }
      refreshView();
    });

    document.getElementById('cal-today-btn')?.addEventListener('click', () => {
      const today = new Date();
      const todayIso = window.store.getDateOffset(0);
      state.calendarYear = today.getFullYear();
      state.calendarMonth = today.getMonth();
      state.selectedCalendarDate = todayIso;
      if (quickDateInput) {
        quickDateInput.value = todayIso;
        syncQuickDatePresets(todayIso);
      }
      refreshView();
    });

    // Clear calendar date filter chip
    document.getElementById('calendar-filter-chip')?.addEventListener('click', () => {
      state.filterWorkspaceByDate = false;
      refreshView();
    });

    // Schedule "+ Add" button (opens modal pre-filled with selected calendar date)
    document.getElementById('schedule-add-btn')?.addEventListener('click', () => {
      openTaskModal(null, state.selectedCalendarDate);
    });

    // Global Search
    let searchTimer;
    document.getElementById('global-search').addEventListener('input', (e) => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        state.search = e.target.value;
        document.getElementById('clear-search-btn').style.display = state.search ? 'flex' : 'none';
        refreshView();
      }, 120);
    });
    document.getElementById('clear-search-btn').addEventListener('click', () => {
      const gs = document.getElementById('global-search');
      gs.value = ''; state.search = '';
      document.getElementById('clear-search-btn').style.display = 'none';
      refreshView(); gs.focus();
    });

    // Sidebar Navigation
    document.querySelectorAll('.sidebar-nav .nav-item').forEach(item => {
      item.addEventListener('click', () => {
        selectPlannerView(item.getAttribute('data-view'), 'all');
        if (window.innerWidth <= 900) {
          document.getElementById('app-sidebar').classList.remove('open');
          document.getElementById('sidebar-backdrop')?.classList.remove('active');
        }
      });
    });

    // Status Filter Pills
    document.getElementById('status-filters').addEventListener('click', (e) => {
      const pill = e.target.closest('.pill');
      if (!pill) return;
      document.querySelectorAll('#status-filters .pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      state.status = pill.getAttribute('data-status');
      refreshView();
    });

    // Priority & Sort Dropdowns
    document.getElementById('priority-filter-select').addEventListener('change', (e) => {
      state.priority = e.target.value;
      refreshView();
    });
    document.getElementById('sort-select').addEventListener('change', (e) => {
      state.sort = e.target.value;
      refreshView();
    });

    // View Switcher (Board, List, Timeline)
    document.querySelectorAll('.view-switch-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.view-switch-btn').forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        state.displayMode = btn.getAttribute('data-display-mode');
        refreshView();
      });
    });

    // Task Card, Kanban Card, Schedule Item & Up-Next Interactions
    document.addEventListener('click', async (e) => {
      // Toggle task complete (List, Timeline, Board, or Daily Schedule)
      const checkBtn = e.target.closest('.task-checkbox-btn');
      if (checkBtn) {
        e.stopPropagation();
        const container = checkBtn.closest('[data-task-id]');
        const taskId = container?.getAttribute('data-task-id');
        if (!taskId) return;
        await withSync(async () => {
          const result = await window.store.toggleTaskComplete(taskId);
          if (result?.updated?.completed) {
            window.ui.showToast('Task completed', 'info', '✓');
          } else {
            window.ui.showToast('Task reopened', 'info', '○');
          }
        });
        return;
      }

      // Quick Delete
      const delBtn = e.target.closest('.task-action-btn.btn-delete');
      if (delBtn) {
        e.stopPropagation();
        const taskId = delBtn.closest('.task-card')?.getAttribute('data-task-id');
        if (!taskId) return;
        const task = window.store.getTaskById(taskId);
        const confirmed = await showConfirmModal({
          title: 'Delete Task',
          message: task ? `Delete "${task.title}"? This action cannot be undone.` : 'Delete this task?',
          confirmText: 'Delete',
          variant: 'danger'
        });
        if (confirmed) {
          await withSync(() => window.store.deleteTask(taskId));
          window.ui.showToast('Task deleted', 'info', '×');
        }
        return;
      }

      // Open Edit Modal from List card, Kanban card, Schedule item, or Up Next item
      const editBtn = e.target.closest('.task-action-btn.btn-edit');
      const cardMain = e.target.closest('.task-main-info');
      const kanCard = e.target.closest('.kanban-card');
      const schedItem = e.target.closest('.schedule-item');
      const upNextItem = e.target.closest('.up-next-item');

      if (
        editBtn ||
        cardMain ||
        (kanCard && !e.target.closest('.kanban-status-select')) ||
        schedItem ||
        upNextItem
      ) {
        const targetEl = editBtn
          ? editBtn.closest('[data-task-id]')
          : (cardMain ? cardMain.closest('[data-task-id]') : (kanCard || schedItem || upNextItem));
        const taskId = targetEl?.getAttribute('data-task-id');
        if (taskId) openTaskModal(taskId);
      }
    });

    // Kanban Status Select
    document.addEventListener('change', async (e) => {
      if (!e.target.classList.contains('kanban-status-select')) return;
      const taskId = e.target.getAttribute('data-task-id');
      const newStatus = e.target.value;
      await withSync(async () => {
        await window.store.updateTask(taskId, { status: newStatus });
        const label = newStatus === 'in_progress' ? 'In Progress' : newStatus === 'completed' ? 'Completed' : 'To Do';
        window.ui.showToast(`Moved to ${label}`, 'info', '→');
      });
    });

    // New Task Buttons
    document.getElementById('new-task-btn').addEventListener('click', () => openTaskModal(null));
    document.getElementById('empty-add-btn').addEventListener('click', () => openTaskModal(null));
    document.getElementById('empty-clear-filter-btn').addEventListener('click', resetFilters);

    // Task Modal Handlers
    document.getElementById('close-task-modal-btn').addEventListener('click', closeTaskModal);
    document.getElementById('cancel-task-modal-btn').addEventListener('click', closeTaskModal);
    document.getElementById('task-modal').addEventListener('click', (e) => {
      if (e.target.id === 'task-modal') closeTaskModal();
    });

    document.getElementById('task-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      await saveTaskModal();
    });

    document.getElementById('delete-task-btn').addEventListener('click', async () => {
      const id = document.getElementById('task-form-id').value;
      if (!id) return;
      const task = window.store.getTaskById(id);
      const confirmed = await showConfirmModal({
        title: 'Delete Task',
        message: task ? `Permanently delete "${task.title}"?` : 'Permanently delete this task?',
        confirmText: 'Delete',
        variant: 'danger'
      });
      if (!confirmed) return;
      await withSync(() => window.store.deleteTask(id));
      window.ui.showToast('Task deleted', 'info', '×');
      closeTaskModal();
    });

    // Subtasks inside Task Modal
    document.getElementById('add-subtask-btn').addEventListener('click', addSubtaskItem);
    document.getElementById('new-subtask-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); addSubtaskItem(); }
    });

    // Category Modal
    document.getElementById('add-category-btn').addEventListener('click', () => {
      document.getElementById('cat-name-input').value = '';
      document.getElementById('category-modal').style.display = 'flex';
      document.getElementById('cat-name-input').focus();
    });
    ['close-category-modal-btn', 'cancel-category-btn'].forEach(id => {
      document.getElementById(id).addEventListener('click', () => document.getElementById('category-modal').style.display = 'none');
    });
    document.getElementById('category-modal').addEventListener('click', (e) => {
      if (e.target.id === 'category-modal') document.getElementById('category-modal').style.display = 'none';
    });

    document.getElementById('emoji-picker').addEventListener('click', (e) => {
      const btn = e.target.closest('.emoji-btn');
      if (!btn) return;
      document.querySelectorAll('#emoji-picker .emoji-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
    document.getElementById('color-picker').addEventListener('click', (e) => {
      const sw = e.target.closest('.color-swatch');
      if (!sw) return;
      document.querySelectorAll('#color-picker .color-swatch').forEach(s => s.classList.remove('active'));
      sw.classList.add('active');
    });

    document.getElementById('category-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('cat-name-input').value.trim();
      if (!name) return;
      const icon = document.querySelector('#emoji-picker .emoji-btn.active')?.getAttribute('data-emoji') || 'folder';
      const color = document.querySelector('#color-picker .color-swatch.active')?.getAttribute('data-color') || '#52745B';
      await withSync(async () => {
        const cat = await window.store.addCategory(name, icon, color);
        document.getElementById('category-modal').style.display = 'none';
        window.ui.showToast(`Notebook "${cat.name}" created`, 'info', '+');
      });
    });

    // Data Export / Summary Modal
    document.getElementById('data-manager-btn')?.addEventListener('click', () => {
      document.getElementById('data-modal').style.display = 'flex';
    });
    document.getElementById('close-data-modal-btn')?.addEventListener('click', () => {
      document.getElementById('data-modal').style.display = 'none';
    });
    document.getElementById('data-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'data-modal') document.getElementById('data-modal').style.display = 'none';
    });

    document.getElementById('export-json-btn')?.addEventListener('click', () => {
      window.store.exportJSON();
      window.ui.showToast('Summary exported as JSON', 'info', '↓');
    });

    document.getElementById('clear-completed-btn')?.addEventListener('click', async () => {
      const confirmed = await showConfirmModal({
        title: 'Clear Completed',
        message: 'Permanently remove all completed tasks?',
        confirmText: 'Clear Completed',
        variant: 'danger'
      });
      if (!confirmed) return;
      await withSync(async () => {
        const n = await window.store.clearCompleted();
        window.ui.showToast(`Cleared ${n} completed tasks`, 'info', '✓');
        document.getElementById('data-modal').style.display = 'none';
      });
    });

    // In-App Confirmation Modal Handlers
    document.getElementById('confirm-ok-btn')?.addEventListener('click', () => resolveConfirmModal(true));
    document.getElementById('confirm-cancel-btn')?.addEventListener('click', () => resolveConfirmModal(false));
    document.getElementById('close-confirm-modal-btn')?.addEventListener('click', () => resolveConfirmModal(false));
    document.getElementById('confirm-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'confirm-modal') resolveConfirmModal(false);
    });

    // Theme Toggle Button
    document.getElementById('theme-toggle-btn').addEventListener('click', toggleTheme);

    // User Profile Dropdown Toggle
    const userAvatarBtn = document.getElementById('user-avatar-btn');
    const userDropdown = document.getElementById('user-dropdown');
    if (userAvatarBtn && userDropdown) {
      userAvatarBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = userDropdown.classList.toggle('open');
        userAvatarBtn.classList.toggle('active', isOpen);
        userAvatarBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });

      userDropdown.addEventListener('click', (e) => {
        e.stopPropagation();
      });

      document.addEventListener('click', () => {
        userDropdown.classList.remove('open');
        userAvatarBtn.classList.remove('active');
        userAvatarBtn.setAttribute('aria-expanded', 'false');
      });
    }

    // Sidebar Toggle (Desktop Collapse & Mobile Drawer)
    const sidebarToggleBtn = document.getElementById('sidebar-toggle-btn');
    const sidebar = document.getElementById('app-sidebar');
    const sidebarBackdrop = document.getElementById('sidebar-backdrop');

    if (sidebarToggleBtn && sidebar) {
      sidebarToggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isMobile = window.innerWidth <= 900;
        if (isMobile) {
          const isOpen = sidebar.classList.toggle('open');
          if (sidebarBackdrop) sidebarBackdrop.classList.toggle('active', isOpen);
        } else {
          const isCollapsed = sidebar.classList.toggle('collapsed');
          sidebarToggleBtn.classList.toggle('active', isCollapsed);
        }
      });

      if (sidebarBackdrop) {
        sidebarBackdrop.addEventListener('click', () => {
          sidebar.classList.remove('open');
          sidebarBackdrop.classList.remove('active');
        });
      }

      sidebar.addEventListener('click', (e) => {
        if (window.innerWidth <= 900 && (e.target.closest('.nav-item') || e.target.closest('.cat-item'))) {
          sidebar.classList.remove('open');
          if (sidebarBackdrop) sidebarBackdrop.classList.remove('active');
        }
      });
    }

    // Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      const inInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);
      if (e.key === '/' && !inInput) { e.preventDefault(); document.getElementById('global-search').focus(); }
      if (e.key === 'Escape') {
        const confirmModal = document.getElementById('confirm-modal');
        if (confirmModal && confirmModal.style.display === 'flex') {
          resolveConfirmModal(false);
          return;
        }
        closeTaskModal();
        document.getElementById('category-modal').style.display = 'none';
        document.getElementById('data-modal').style.display = 'none';
        userDropdown?.classList.remove('open');
        userAvatarBtn?.classList.remove('active');
        userAvatarBtn?.setAttribute('aria-expanded', 'false');
        if (sidebar && window.innerWidth <= 900) {
          sidebar.classList.remove('open');
          sidebarBackdrop?.classList.remove('active');
        }
      }
      if ((e.key === 'n' || e.key === 'N') && !inInput) { e.preventDefault(); openTaskModal(null); }
    });
  }

  /* =========================================================================
   * Subtask Management Helpers
   * ====================================================================== */
  function addSubtaskItem() {
    const input = document.getElementById('new-subtask-input');
    const title = input.value.trim();
    if (!title) return;
    state.modalSubtasks.push({ id: 'st_' + Date.now(), title, completed: false });
    input.value = '';
    renderModalSubtasks();
    input.focus();
  }

  function renderModalSubtasks() {
    const listEl = document.getElementById('subtask-list');
    if (!listEl) return;
    listEl.innerHTML = state.modalSubtasks.map((st, idx) => `
      <div class="subtask-item ${st.completed ? 'completed' : ''}">
        <input type="checkbox" data-subtask-idx="${idx}" ${st.completed ? 'checked' : ''}>
        <span class="subtask-item-title">${window.ui.escapeHTML(st.title)}</span>
        <button type="button" class="subtask-delete-btn" data-delete-idx="${idx}">&times;</button>
      </div>`).join('');

    const done = state.modalSubtasks.filter(s => s.completed).length;
    const countEl = document.getElementById('subtask-completion-count');
    if (countEl) countEl.textContent = `${done}/${state.modalSubtasks.length}`;

    listEl.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.addEventListener('change', (e) => {
        state.modalSubtasks[+e.target.getAttribute('data-subtask-idx')].completed = e.target.checked;
        renderModalSubtasks();
      });
    });
    listEl.querySelectorAll('.subtask-delete-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.modalSubtasks.splice(+btn.getAttribute('data-delete-idx'), 1);
        renderModalSubtasks();
      });
    });
  }

  /* =========================================================================
   * Task Modal Form Handlers
   * ====================================================================== */
  function openTaskModal(taskId, defaultDueDate = null) {
    window.ui.populateCategorySelects(state.category !== 'all' ? state.category : 'office');
    const delBtn = document.getElementById('delete-task-btn');

    if (taskId) {
      const task = window.store.getTaskById(taskId);
      if (!task) return;
      document.getElementById('modal-task-title').textContent = 'Task Details';
      document.getElementById('task-form-id').value = task.id;
      document.getElementById('task-form-title').value = task.title;
      document.getElementById('task-form-category').value = task.categoryId;
      document.getElementById('task-form-priority').value = task.priority;
      document.getElementById('task-form-due-date').value = task.dueDate || window.store.getDateOffset(0);
      document.getElementById('task-form-due-time').value = task.dueTime || '';
      document.getElementById('task-form-description').value = task.description || '';
      document.getElementById('task-form-tags').value = (task.tags || []).join(', ');
      state.modalSubtasks = JSON.parse(JSON.stringify(task.subtasks || []));
      delBtn.style.display = 'inline-flex';
    } else {
      document.getElementById('modal-task-title').textContent = 'New Task';
      document.getElementById('task-form-id').value = '';
      document.getElementById('task-form-title').value = '';
      document.getElementById('task-form-category').value = state.category !== 'all' ? state.category : 'office';
      document.getElementById('task-form-priority').value = 'medium';
      document.getElementById('task-form-due-date').value = defaultDueDate || state.selectedCalendarDate || window.store.getDateOffset(0);
      document.getElementById('task-form-due-time').value = '';
      document.getElementById('task-form-description').value = '';
      document.getElementById('task-form-tags').value = '';
      state.modalSubtasks = [];
      delBtn.style.display = 'none';
    }

    renderModalSubtasks();
    document.getElementById('task-modal').style.display = 'flex';
    document.getElementById('task-form-title').focus();
  }

  function closeTaskModal() {
    document.getElementById('task-modal').style.display = 'none';
  }

  async function saveTaskModal() {
    const id = document.getElementById('task-form-id').value;
    const title = document.getElementById('task-form-title').value.trim();
    const categoryId = document.getElementById('task-form-category').value;
    const priority = document.getElementById('task-form-priority').value;
    const dueDate = document.getElementById('task-form-due-date').value;
    const dueTime = document.getElementById('task-form-due-time').value;
    const description = document.getElementById('task-form-description').value.trim();
    const tags = document.getElementById('task-form-tags').value.split(',').map(t => t.trim()).filter(Boolean);
    if (!title) return;

    const saveBtn = document.getElementById('save-task-btn');
    saveBtn.disabled = true;
    await withSync(async () => {
      if (id) {
        await window.store.updateTask(id, { title, categoryId, priority, dueDate, dueTime, description, subtasks: state.modalSubtasks, tags });
        window.ui.showToast('Task updated', 'info', '✓');
      } else {
        await window.store.addTask({ title, categoryId, priority, dueDate, dueTime, description, subtasks: state.modalSubtasks, tags });
        window.ui.showToast('Task created', 'info', '+');
      }
    });
    saveBtn.disabled = false;
    closeTaskModal();
  }

  /* =========================================================================
   * Reset Filters
   * ====================================================================== */
  function resetFilters() {
    state.view = 'all';
    state.category = 'all';
    state.status = 'all';
    state.priority = 'all';
    state.search = '';
    state.filterWorkspaceByDate = false;
    document.getElementById('global-search').value = '';
    document.getElementById('clear-search-btn').style.display = 'none';
    document.querySelectorAll('.sidebar-nav .nav-item').forEach(i => i.classList.toggle('active', i.getAttribute('data-view') === 'all'));
    document.querySelectorAll('#status-filters .pill').forEach(p => p.classList.toggle('active', p.getAttribute('data-status') === 'all'));
    document.getElementById('priority-filter-select').value = 'all';
    updateHeaderTitles();
    refreshView();
  }

  /* =========================================================================
   * Botanical Theme Controller (Light & Dark + System Preference)
   * ====================================================================== */
  function setupTheme() {
    const saved = localStorage.getItem('planee_theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(saved || (prefersDark ? 'dark' : 'light'));

    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        if (!localStorage.getItem('planee_theme')) {
          applyTheme(e.matches ? 'dark' : 'light');
        }
      });
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    localStorage.setItem('planee_theme', next);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const icon = document.getElementById('theme-label-icon');
    const text = document.getElementById('theme-label-text');
    if (icon && text) {
      if (theme === 'dark') {
        icon.innerHTML = window.ui.renderIcon('sun');
        text.textContent = 'Light';
      } else {
        icon.innerHTML = window.ui.renderIcon('moon');
        text.textContent = 'Dark';
      }
    }
  }

});
