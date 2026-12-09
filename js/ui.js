/**
 * Planee — UI Rendering & View Engine (Botanical Minimal Edition)
 * Manages DOM updates, welcome hero, calendar widget, daily schedule,
 * overview stats, task cards, Board (Kanban), List, Timeline, and toasts.
 */

class PlaneeUI {
  constructor() {
    this.toastContainer = document.getElementById('toast-container');
    this._activeCustomSelect = null;
    this._customSelectPortal = null;
    this._customSelectGlobalsBound = false;
  }

  // Render crisp monochrome outline SVG icons (adapts via --icon-color)
  renderIcon(iconKey) {
    const keyMap = {
      '💼': 'briefcase',
      '🏠': 'home',
      '📚': 'book',
      '🔧': 'wrench',
      '🛒': 'cart',
      '📁': 'folder',
      '🚀': 'rocket',
      '🎯': 'target',
      '💡': 'bulb',
      '💰': 'terminal',
      '🏃': 'activity',
      '📌': 'pin',
      '☀️': 'sun',
      '🌙': 'moon'
    };

    const resolved = keyMap[iconKey] || iconKey || 'folder';

    const svgs = {
      briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>',
      home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
      book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
      wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
      cart: '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>',
      folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
      rocket: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/>',
      target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
      bulb: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14"/>',
      terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
      activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
      pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
      sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
      moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
      eclipse: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor" stroke="none"/>',
      clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 15 15"/>',
      chevronRight: '<polyline points="9 18 15 12 9 6"/>'
    };

    const inner = svgs[resolved] || svgs.folder;
    return `<svg class="ui-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  }

  // Format 24h HH:MM string into clean readable 12h time
  formatTime12h(timeStr) {
    if (!timeStr) return '';
    const [hStr, mStr] = timeStr.split(':');
    const h = parseInt(hStr, 10);
    if (Number.isNaN(h)) return timeStr;
    const suffix = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 || 12;
    return `${hour12}:${mStr || '00'} ${suffix}`;
  }

  formatReadableDate(isoDate) {
    if (!isoDate) return '';
    const [y, m, d] = isoDate.split('-').map(Number);
    if (!y || !m || !d) return isoDate;
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  }

  // Helper: Format Due Date Badge
  formatDueDateBadge(dueDate, dueTime, isCompleted = false) {
    if (!dueDate) return { text: 'No due date', className: 'no-date', isOverdue: false };

    const todayStr = window.store.getDateOffset(0);
    const tomorrowStr = window.store.getDateOffset(1);
    const yesterdayStr = window.store.getDateOffset(-1);

    let label = '';
    let className = 'upcoming';
    let isOverdue = false;

    if (isCompleted) {
      if (dueDate === todayStr) label = 'Today';
      else if (dueDate === tomorrowStr) label = 'Tomorrow';
      else label = this.formatReadableDate(dueDate);
      className = 'upcoming';
    } else if (dueDate === todayStr) {
      label = 'Today';
      className = 'today';
    } else if (dueDate === tomorrowStr) {
      label = 'Tomorrow';
      className = 'upcoming';
    } else if (dueDate === yesterdayStr) {
      label = 'Overdue · 1d';
      className = 'overdue';
      isOverdue = true;
    } else if (dueDate < todayStr) {
      const diffMs = new Date(todayStr).getTime() - new Date(dueDate).getTime();
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      label = `Overdue · ${diffDays}d`;
      className = 'overdue';
      isOverdue = true;
    } else {
      label = this.formatReadableDate(dueDate);
      className = 'upcoming';
    }

    if (dueTime) {
      label += ` · ${this.formatTime12h(dueTime)}`;
    }

    return { text: label, className, isOverdue };
  }

  formatPriority(priority) {
    switch (priority) {
      case 'urgent': return { label: 'Urgent', class: 'urgent' };
      case 'high': return { label: 'High', class: 'high' };
      case 'medium': return { label: 'Medium', class: 'medium' };
      case 'low':
      default: return { label: 'Low', class: 'low' };
    }
  }

  // --- Render Welcome Hero Banner ---
  renderWelcomeHero(user, stats, tasks) {
    const greetingEl = document.getElementById('welcome-greeting');
    const dateEl = document.getElementById('welcome-date-label');
    const msgEl = document.getElementById('welcome-message');
    const ringEl = document.getElementById('hero-progress-ring');
    const ringTextEl = document.getElementById('hero-progress-text');
    const upNextEl = document.getElementById('up-next-list');

    const now = new Date();
    const hr = now.getHours();
    const partOfDay = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    const rawName = user?.displayName || (user?.email ? user.email.split('@')[0] : '');
    const firstName = rawName && rawName !== 'dev_local' ? rawName.split(' ')[0] : '';

    if (greetingEl) {
      greetingEl.textContent = firstName ? `${partOfDay}, ${firstName}` : partOfDay;
    }
    if (dateEl) {
      dateEl.textContent = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
    }

    const todayStr = window.store.getDateOffset(0);
    const todayAll = tasks.filter(t => t.dueDate === todayStr);
    const todayDone = todayAll.filter(t => t.completed).length;
    const todayOpen = todayAll.length - todayDone;
    const dailyPct = todayAll.length > 0 ? Math.round((todayDone / todayAll.length) * 100) : stats.rate;

    if (msgEl) {
      if (todayOpen > 0) {
        msgEl.textContent = `You have ${todayOpen} ${todayOpen === 1 ? 'task' : 'tasks'} remaining today${stats.overdue > 0 ? ` and ${stats.overdue} overdue` : ''}.`;
      } else if (todayAll.length > 0) {
        msgEl.textContent = `All ${todayAll.length} tasks scheduled for today are complete.`;
      } else if (stats.active > 0) {
        msgEl.textContent = `No tasks due today — ${stats.active} active ${stats.active === 1 ? 'task' : 'tasks'} across your planner.`;
      } else {
        msgEl.textContent = 'Your schedule is open. Add a task below to start your day.';
      }
    }

    if (ringEl && ringTextEl) {
      const circumference = 94.25; // 2 * pi * 15
      const offset = circumference - (Math.min(100, Math.max(0, dailyPct)) / 100) * circumference;
      ringEl.style.strokeDashoffset = String(offset);
      ringTextEl.textContent = todayAll.length > 0 ? `${dailyPct}% today` : `${stats.rate}% overall`;
    }

    // Up Next: Next 2 upcoming/today incomplete tasks ordered by dueDate + dueTime
    if (upNextEl) {
      const upNext = tasks
        .filter(t => !t.completed && (!t.dueDate || t.dueDate >= todayStr))
        .sort((a, b) => {
          const da = `${a.dueDate || '9999-12-31'} ${a.dueTime || '23:59'}`;
          const db = `${b.dueDate || '9999-12-31'} ${b.dueTime || '23:59'}`;
          return da.localeCompare(db);
        })
        .slice(0, 2);

      if (upNext.length === 0) {
        upNextEl.innerHTML = `
          <div class="up-next-empty">
            <span>Nothing queued ahead</span>
          </div>
        `;
      } else {
        upNextEl.innerHTML = upNext.map(t => {
          const cat = window.store.getCategoryById(t.categoryId);
          const timeText = t.dueTime ? this.formatTime12h(t.dueTime) : (t.dueDate === todayStr ? 'Today' : this.formatReadableDate(t.dueDate));
          return `
            <button type="button" class="up-next-item" data-task-id="${t.id}">
              <span class="up-next-bar" style="background:${cat.color || 'var(--primary)'};"></span>
              <span class="up-next-meta">
                <span class="up-next-item-title">${this.escapeHTML(t.title)}</span>
                <span class="up-next-item-time">${this.escapeHTML(timeText)} · ${this.escapeHTML(cat.name)}</span>
              </span>
            </button>
          `;
        }).join('');
      }
    }
  }

  // --- Render Interactive Monthly Calendar ---
  renderCalendar(year, month, selectedDate, tasks, onSelectDate) {
    const gridEl = document.getElementById('calendar-days-grid');
    const monthEl = document.getElementById('cal-month-label');
    const yearEl = document.getElementById('cal-year-label');
    if (!gridEl) return;

    const monthDate = new Date(year, month, 1);
    if (monthEl) monthEl.textContent = monthDate.toLocaleDateString(undefined, { month: 'long' });
    if (yearEl) yearEl.textContent = String(year);

    const todayStr = window.store.getDateOffset(0);

    // Group tasks by dueDate for subtle calendar dots
    const dayTaskMap = {};
    tasks.forEach(t => {
      if (!t.dueDate) return;
      if (!dayTaskMap[t.dueDate]) dayTaskMap[t.dueDate] = [];
      dayTaskMap[t.dueDate].push(t);
    });

    // Monday-first grid offset (0 = Mon ... 6 = Sun)
    const firstDayJs = monthDate.getDay();
    const startOffset = (firstDayJs + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const cells = [];

    // Trailing days from previous month
    for (let i = startOffset - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const prevDate = new Date(year, month - 1, d);
      const iso = this._toISO(prevDate);
      cells.push({ day: d, iso, isOutside: true });
    }

    // Days in current month
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = this._toISO(new Date(year, month, d));
      cells.push({ day: d, iso, isOutside: false });
    }

    // Fill remainder to complete 6 rows (42 cells) or 5 rows (35 cells)
    const totalNeeded = cells.length <= 35 ? 35 : 42;
    let nextDay = 1;
    while (cells.length < totalNeeded) {
      const iso = this._toISO(new Date(year, month + 1, nextDay));
      cells.push({ day: nextDay, iso, isOutside: true });
      nextDay++;
    }

    gridEl.innerHTML = cells.map(cell => {
      const isToday = cell.iso === todayStr;
      const isSelected = cell.iso === selectedDate;
      const dayTasks = dayTaskMap[cell.iso] || [];
      const dots = dayTasks.slice(0, 3).map(t => {
        if (t.completed) return '<span class="cal-dot cal-dot-done"></span>';
        if (cell.iso < todayStr) return '<span class="cal-dot cal-dot-overdue"></span>';
        return '<span class="cal-dot cal-dot-open"></span>';
      }).join('');

      return `
        <button
          type="button"
          class="cal-day-cell ${cell.isOutside ? 'is-outside' : ''} ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''}"
          data-cal-date="${cell.iso}"
          aria-label="${cell.iso}${dayTasks.length ? `, ${dayTasks.length} tasks` : ''}"
          aria-pressed="${isSelected ? 'true' : 'false'}"
        >
          <span class="cal-day-num">${cell.day}</span>
          <span class="cal-dots-row">${dots}</span>
        </button>
      `;
    }).join('');

    gridEl.querySelectorAll('.cal-day-cell').forEach(btn => {
      btn.addEventListener('click', () => {
        onSelectDate(btn.getAttribute('data-cal-date'));
      });
    });
  }

  _toISO(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  // --- Render Categories in Sidebar ---
  renderCategoryList(activeCategoryId, onSelectCategory) {
    const listEl = document.getElementById('category-list');
    if (!listEl) return;

    const categories = window.store.getCategories();
    const stats = window.store.getStatistics();

    listEl.innerHTML = categories.map(cat => {
      const isActive = activeCategoryId === cat.id;
      const count = stats.categoryCounts[cat.id] || 0;
      return `
        <button class="cat-item ${isActive ? 'active' : ''}" data-cat-id="${cat.id}" style="--cat-accent: ${cat.color}">
          <span class="cat-icon-badge">${this.renderIcon(cat.icon)}</span>
          <span class="cat-name">${this.escapeHTML(cat.name)}</span>
          <span class="cat-dot-mini" style="background:${cat.color};"></span>
          <span class="cat-count">${count}</span>
        </button>
      `;
    }).join('');

    listEl.querySelectorAll('.cat-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const catId = btn.getAttribute('data-cat-id');
        onSelectCategory(catId);
      });
    });
  }

  // --- Render Category Select Dropdowns ---
  populateCategorySelects(selectedId = 'office') {
    const selects = [
      document.getElementById('quick-add-category'),
      document.getElementById('task-form-category')
    ];

    const categories = window.store.getCategories();

    selects.forEach(sel => {
      if (!sel) return;
      sel.innerHTML = categories.map(c => `
        <option value="${c.id}" ${c.id === selectedId ? 'selected' : ''}>
          ${this.escapeHTML(c.name)}
        </option>
      `).join('');
      this.initCustomSelect(sel);
    });
  }

  // --- Render Task Card (List & Timeline) ---
  createTaskCardHTML(task) {
    const category = window.store.getCategoryById(task.categoryId);
    const dateBadge = this.formatDueDateBadge(task.dueDate, task.dueTime, task.completed);
    const completedSubtasks = (task.subtasks || []).filter(st => st.completed).length;
    const totalSubtasks = (task.subtasks || []).length;
    const pri = this.formatPriority(task.priority);

    const isOverdue = !task.completed && dateBadge.isOverdue;

    return `
      <div class="task-card ${task.completed ? 'is-completed' : ''} ${isOverdue ? 'is-overdue' : ''} priority-${task.priority}" data-task-id="${task.id}">
        <div class="task-checkbox-container">
          <button type="button" class="task-checkbox-btn" title="${task.completed ? 'Mark Open' : 'Mark Completed'}" aria-label="Toggle task status">
            <svg viewBox="0 0 24 24" fill="none"><polyline points="20 6 9 17 4 12"/></svg>
          </button>
        </div>

        <div class="task-main-info" title="Click to view details and edit">
          <div class="task-title-line">
            <span class="task-title">${this.escapeHTML(task.title)}</span>
            <span class="priority-tag ${pri.class}">${pri.label}</span>
          </div>

          <div class="task-meta-line">
            <span class="category-pill">
              <span class="cat-dot" style="background:${category.color || 'var(--primary)'};"></span>
              <span>${this.escapeHTML(category.name)}</span>
            </span>

            <span class="due-badge ${dateBadge.className}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 15 15"/></svg>
              <span>${dateBadge.text}</span>
            </span>

            ${totalSubtasks > 0 ? `
              <span class="subtask-badge" title="${completedSubtasks} of ${totalSubtasks} checklist items completed">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>
                <span>${completedSubtasks}/${totalSubtasks}</span>
              </span>
            ` : ''}

            ${(task.tags || []).map(t => `<span class="tag-chip">#${this.escapeHTML(t)}</span>`).join('')}
          </div>
        </div>

        <div class="task-actions">
          <button type="button" class="task-action-btn btn-edit" title="Edit Task" aria-label="Edit task">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button type="button" class="task-action-btn btn-delete" title="Delete Task" aria-label="Delete task">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      </div>
    `;
  }

  // --- Render List View ---
  renderListView(tasks, viewFilter) {
    const container = document.getElementById('task-groups-container');
    if (!container) return;

    if (tasks.length === 0) {
      container.innerHTML = '';
      return;
    }

    const todayStr = window.store.getDateOffset(0);

    if (viewFilter === 'completed') {
      container.innerHTML = `
        <div class="task-group">
          <div class="task-group-header">
            <span class="task-group-title text-sage">Completed</span>
            <span class="task-group-badge">${tasks.length}</span>
            <button type="button" class="clear-completed-inline-btn" data-action="clear-completed" title="Delete all completed tasks">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              </svg>
              <span>Clear all</span>
            </button>
          </div>
          <div class="task-list">
            ${tasks.map(t => this.createTaskCardHTML(t)).join('')}
          </div>
        </div>
      `;
      return;
    }

    if (viewFilter === 'today' || viewFilter === 'overdue') {
      container.innerHTML = `
        <div class="task-list">
          ${tasks.map(t => this.createTaskCardHTML(t)).join('')}
        </div>
      `;
      return;
    }

    const overdueTasks = tasks.filter(t => !t.completed && t.dueDate < todayStr);
    const todayTasks = tasks.filter(t => !t.completed && t.dueDate === todayStr);
    const upcomingTasks = tasks.filter(t => !t.completed && t.dueDate > todayStr);
    const completedTasks = tasks.filter(t => t.completed);

    let html = '';

    if (overdueTasks.length > 0) {
      html += `
        <div class="task-group">
          <div class="task-group-header">
            <span class="task-group-title text-danger">Overdue</span>
            <span class="task-group-badge badge-red">${overdueTasks.length}</span>
          </div>
          <div class="task-list">
            ${overdueTasks.map(t => this.createTaskCardHTML(t)).join('')}
          </div>
        </div>
      `;
    }

    if (todayTasks.length > 0) {
      html += `
        <div class="task-group">
          <div class="task-group-header">
            <span class="task-group-title text-amber">Today</span>
            <span class="task-group-badge badge-amber">${todayTasks.length}</span>
          </div>
          <div class="task-list">
            ${todayTasks.map(t => this.createTaskCardHTML(t)).join('')}
          </div>
        </div>
      `;
    }

    if (upcomingTasks.length > 0) {
      html += `
        <div class="task-group">
          <div class="task-group-header">
            <span class="task-group-title">Upcoming</span>
            <span class="task-group-badge">${upcomingTasks.length}</span>
          </div>
          <div class="task-list">
            ${upcomingTasks.map(t => this.createTaskCardHTML(t)).join('')}
          </div>
        </div>
      `;
    }

    if (completedTasks.length > 0) {
      html += `
        <div class="task-group">
          <div class="task-group-header">
            <span class="task-group-title text-sage">Completed</span>
            <span class="task-group-badge">${completedTasks.length}</span>
            <button type="button" class="clear-completed-inline-btn" data-action="clear-completed" title="Delete all completed tasks">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              </svg>
              <span>Clear all</span>
            </button>
          </div>
          <div class="task-list">
            ${completedTasks.map(t => this.createTaskCardHTML(t)).join('')}
          </div>
        </div>
      `;
    }

    container.innerHTML = html;
  }

  // --- Render Kanban Board View ---
  renderKanbanView(tasks) {
    const todoCards = document.getElementById('kanban-cards-todo');
    const inProgCards = document.getElementById('kanban-cards-in_progress');
    const completedCards = document.getElementById('kanban-cards-completed');

    if (!todoCards || !inProgCards || !completedCards) return;

    const todoTasks = tasks.filter(t => !t.completed && (t.status === 'todo' || !t.status));
    const inProgressTasks = tasks.filter(t => !t.completed && t.status === 'in_progress');
    const doneTasks = tasks.filter(t => t.completed || t.status === 'completed');

    document.getElementById('kanban-count-todo').textContent = todoTasks.length;
    document.getElementById('kanban-count-in_progress').textContent = inProgressTasks.length;
    document.getElementById('kanban-count-completed').textContent = doneTasks.length;

    const clearBoardBtn = document.getElementById('clear-completed-board-btn');
    if (clearBoardBtn) {
      clearBoardBtn.style.display = doneTasks.length > 0 ? 'inline-flex' : 'none';
    }

    const renderCard = (t) => {
      const cat = window.store.getCategoryById(t.categoryId);
      const dateBadge = this.formatDueDateBadge(t.dueDate, t.dueTime, t.completed);
      const pri = this.formatPriority(t.priority);
      const subtasks = t.subtasks || [];
      const doneSub = subtasks.filter(s => s.completed).length;

      return `
        <div class="kanban-card ${t.completed ? 'is-completed' : ''} priority-${t.priority}" data-task-id="${t.id}">
          <div class="kanban-card-top">
            <span class="category-pill">
              <span class="cat-dot" style="background:${cat.color || 'var(--primary)'};"></span>
              <span>${this.escapeHTML(cat.name)}</span>
            </span>
            <div class="kanban-card-top-right">
              <span class="priority-tag ${pri.class}">${pri.label}</span>
              <button type="button" class="task-action-btn btn-delete kanban-delete-btn" title="Delete Task" aria-label="Delete task">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              </button>
            </div>
          </div>

          <div class="kanban-card-title-row">
            <button type="button" class="task-checkbox-btn kanban-check-btn" title="${t.completed ? 'Mark Open' : 'Mark Completed'}" aria-label="Toggle task status">
              <svg viewBox="0 0 24 24" fill="none"><polyline points="20 6 9 17 4 12"/></svg>
            </button>
            <div class="kanban-card-title">${this.escapeHTML(t.title)}</div>
          </div>

          ${t.description ? `<p class="kanban-card-desc">${this.escapeHTML(t.description)}</p>` : ''}

          <div class="kanban-card-footer">
            <div class="kanban-meta-left">
              <span class="due-badge ${dateBadge.className}">
                ${dateBadge.text}
              </span>
              ${subtasks.length > 0 ? `<span class="subtask-badge">${doneSub}/${subtasks.length}</span>` : ''}
            </div>
            <select class="kanban-status-select" data-task-id="${t.id}" title="Move status">
              <option value="todo" ${(!t.completed && (t.status === 'todo' || !t.status)) ? 'selected' : ''}>To Do</option>
              <option value="in_progress" ${(!t.completed && t.status === 'in_progress') ? 'selected' : ''}>In Progress</option>
              <option value="completed" ${t.completed ? 'selected' : ''}>Completed</option>
            </select>
          </div>
        </div>
      `;
    };

    todoCards.innerHTML = todoTasks.map(renderCard).join('');
    inProgCards.innerHTML = inProgressTasks.map(renderCard).join('');
    completedCards.innerHTML = doneTasks.map(renderCard).join('');

    const kanbanRoot = document.getElementById('view-kanban');
    if (kanbanRoot) this.enhanceAllSelects(kanbanRoot);
  }

  // --- Render Schedule / Timeline View ---
  renderAgendaView(tasks) {
    const container = document.getElementById('agenda-container');
    if (!container) return;

    if (tasks.length === 0) {
      container.innerHTML = '';
      return;
    }

    const dateGroups = {};
    tasks.forEach(t => {
      const dateKey = t.dueDate || 'Unassigned';
      if (!dateGroups[dateKey]) {
        dateGroups[dateKey] = [];
      }
      dateGroups[dateKey].push(t);
    });

    const sortedDates = Object.keys(dateGroups).sort();
    const todayStr = window.store.getDateOffset(0);

    let html = '';
    sortedDates.forEach(date => {
      let dateTitle = this.formatReadableDate(date);
      let badgeStyle = '';
      const hasOpenOverdue = dateGroups[date].some(t => !t.completed);
      if (date === todayStr) {
        dateTitle = `Today · ${this.formatReadableDate(date)}`;
        badgeStyle = 'badge-amber';
      } else if (date < todayStr && date !== 'Unassigned' && hasOpenOverdue) {
        dateTitle = `Overdue · ${this.formatReadableDate(date)}`;
        badgeStyle = 'badge-red';
      }

      html += `
        <div class="agenda-day-block">
          <div class="agenda-day-header">
            <h3 class="agenda-day-title">${dateTitle}</h3>
            <span class="nav-count ${badgeStyle}">${dateGroups[date].length} ${dateGroups[date].length === 1 ? 'task' : 'tasks'}</span>
          </div>
          <div class="task-list">
            ${dateGroups[date].map(t => this.createTaskCardHTML(t)).join('')}
          </div>
        </div>
      `;
    });

    container.innerHTML = html;
  }

  // --- Render Sidebar Completion Progress Widget ---
  renderProductivityWidget(stats) {
    const fill = document.getElementById('widget-progress-fill');
    const pct = document.getElementById('widget-progress-pct');
    const done = document.getElementById('widget-stat-done');
    const pending = document.getElementById('widget-stat-pending');
    const overdue = document.getElementById('widget-stat-overdue');

    if (fill) fill.style.width = `${stats.rate}%`;
    if (pct) pct.textContent = `${stats.rate}%`;
    if (done) done.textContent = stats.completed;
    if (pending) pending.textContent = stats.active;
    if (overdue) overdue.textContent = stats.overdue;

    const countAll = document.getElementById('count-all');
    const countToday = document.getElementById('count-today');
    const countUpcoming = document.getElementById('count-upcoming');
    const countOverdue = document.getElementById('count-overdue');
    const countCompleted = document.getElementById('count-completed');

    if (countAll) countAll.textContent = stats.total;
    if (countToday) countToday.textContent = stats.dueToday;
    if (countUpcoming) countUpcoming.textContent = stats.upcoming;
    if (countOverdue) countOverdue.textContent = stats.overdue;
    if (countCompleted) countCompleted.textContent = stats.completed;
  }

  // --- Toast Notifications ---
  showToast(message, type = 'info', icon = '✓') {
    if (!this.toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <span class="toast-icon">${icon}</span>
      <span class="toast-message">${this.escapeHTML(message)}</span>
    `;

    this.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      setTimeout(() => toast.remove(), 250);
    }, 2800);
  }

  // --- Theme-Matched Custom Select Dropdowns ---
  _bindCustomSelectGlobals() {
    if (this._customSelectGlobalsBound) return;
    this._customSelectGlobalsBound = true;

    document.addEventListener('click', (e) => {
      if (!this._activeCustomSelect) return;
      if (e.target.closest('#custom-select-portal') || e.target.closest('.custom-select')) return;
      this.closeCustomSelectMenu(false);
    });

    document.addEventListener('scroll', (e) => {
      if (!this._activeCustomSelect) return;
      if (this._customSelectPortal && (e.target === this._customSelectPortal || this._customSelectPortal.contains(e.target))) {
        return;
      }
      this.closeCustomSelectMenu(false);
    }, true);

    window.addEventListener('resize', () => {
      if (this._activeCustomSelect) this.closeCustomSelectMenu(false);
    });
  }

  _ensureCustomSelectPortal() {
    if (this._customSelectPortal && document.body.contains(this._customSelectPortal)) {
      return this._customSelectPortal;
    }
    let portal = document.getElementById('custom-select-portal');
    if (!portal) {
      portal = document.createElement('div');
      portal.id = 'custom-select-portal';
      portal.className = 'custom-select-menu';
      portal.setAttribute('role', 'listbox');
      portal.style.display = 'none';
      document.body.appendChild(portal);
    }
    this._customSelectPortal = portal;
    return portal;
  }

  _getSelectVariant(selectEl) {
    if (selectEl.classList.contains('quick-select')) return 'pill';
    if (selectEl.classList.contains('control-select')) return 'control';
    if (selectEl.classList.contains('kanban-status-select')) return 'kanban';
    if (selectEl.classList.contains('form-control')) return 'modal';
    return 'control';
  }

  enhanceAllSelects(root = document) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('select').forEach(sel => this.initCustomSelect(sel));
  }

  initCustomSelect(selectEl) {
    if (!selectEl) return;
    this._bindCustomSelectGlobals();

    if (selectEl.dataset.customSelectReady === '1') {
      this.syncCustomSelect(selectEl);
      return;
    }

    const parent = selectEl.parentNode;
    if (!parent) return;

    const variant = this._getSelectVariant(selectEl);
    const wrapper = document.createElement('div');
    wrapper.className = `custom-select custom-select--${variant}`;

    parent.insertBefore(wrapper, selectEl);
    wrapper.appendChild(selectEl);

    selectEl.classList.add('sr-select-hidden');
    selectEl.setAttribute('tabindex', '-1');
    selectEl.setAttribute('aria-hidden', 'true');
    selectEl.dataset.customSelectReady = '1';

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'custom-select-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    if (selectEl.title) trigger.title = selectEl.title;

    trigger.innerHTML = `
      <span class="custom-select-label"></span>
      <svg class="custom-select-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M4 6l4 4 4-4"/>
      </svg>
    `;
    wrapper.appendChild(trigger);

    wrapper._selectEl = selectEl;
    wrapper._trigger = trigger;
    selectEl._customWrapper = wrapper;

    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this._activeCustomSelect && this._activeCustomSelect.selectEl === selectEl) {
        this.closeCustomSelectMenu(false);
      } else {
        this.openCustomSelectMenu(selectEl);
      }
    });

    trigger.addEventListener('keydown', (e) => {
      const isOpen = this._activeCustomSelect && this._activeCustomSelect.selectEl === selectEl;
      if (!isOpen) {
        if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
          e.preventDefault();
          e.stopPropagation();
          this.openCustomSelectMenu(selectEl);
        }
        return;
      }

      const portal = this._customSelectPortal;
      const items = portal ? Array.from(portal.querySelectorAll('.custom-select-option')) : [];
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this.closeCustomSelectMenu(true);
      } else if (e.key === 'Tab') {
        this.closeCustomSelectMenu(false);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!items.length) return;
        const currIdx = items.findIndex(el => el.classList.contains('is-focused'));
        let nextIdx = e.key === 'ArrowDown'
          ? (currIdx + 1) % items.length
          : (currIdx <= 0 ? items.length - 1 : currIdx - 1);
        items.forEach(el => el.classList.remove('is-focused'));
        items[nextIdx].classList.add('is-focused');
        items[nextIdx].scrollIntoView?.({ block: 'nearest' });
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const focused = items.find(el => el.classList.contains('is-focused'));
        if (focused) focused.click();
      }
    });

    selectEl.addEventListener('focus', () => trigger.focus());
    selectEl.addEventListener('change', () => this.syncCustomSelect(selectEl));

    this.syncCustomSelect(selectEl);
  }

  syncCustomSelect(selectEl) {
    if (!selectEl || !selectEl._customWrapper) return;
    const trigger = selectEl._customWrapper._trigger;
    const labelEl = trigger?.querySelector('.custom-select-label');
    if (!labelEl) return;

    const options = Array.from(selectEl.options || []);
    const selectedOpt = options[selectEl.selectedIndex] || options.find(o => o.value === selectEl.value) || options[0];
    labelEl.textContent = selectedOpt ? selectedOpt.textContent.trim() : '';
  }

  syncAllCustomSelects() {
    document.querySelectorAll('select[data-custom-select-ready="1"]').forEach(sel => {
      this.syncCustomSelect(sel);
    });
  }

  openCustomSelectMenu(selectEl) {
    if (!selectEl || !selectEl._customWrapper) return;
    const trigger = selectEl._customWrapper._trigger;
    const portal = this._ensureCustomSelectPortal();

    if (this._activeCustomSelect) {
      this.closeCustomSelectMenu(false);
    }

    const options = Array.from(selectEl.options || []);
    if (!options.length) return;

    const variant = this._getSelectVariant(selectEl);
    portal.className = `custom-select-menu custom-select-menu--${variant}`;

    const selectedVal = selectEl.value;
    portal.innerHTML = options.map((opt) => {
      const isSelected = opt.value === selectedVal;
      return `
        <button
          type="button"
          class="custom-select-option ${isSelected ? 'is-selected is-focused' : ''}"
          role="option"
          aria-selected="${isSelected ? 'true' : 'false'}"
          data-value="${this.escapeHTML(opt.value)}"
        >
          <span class="custom-select-option-check" aria-hidden="true">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3.5 8.5 6.5 11.5 12.5 4.5"/>
            </svg>
          </span>
          <span class="custom-select-option-text">${this.escapeHTML(opt.textContent.trim())}</span>
        </button>
      `;
    }).join('');

    portal.querySelectorAll('.custom-select-option').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const nextVal = btn.getAttribute('data-value');
        const changed = selectEl.value !== nextVal;
        selectEl.value = nextVal;
        this.syncCustomSelect(selectEl);
        this.closeCustomSelectMenu(true);
        if (changed) {
          selectEl.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
    });

    // Position menu relative to trigger without clipping in overflow ancestors
    portal.style.visibility = 'hidden';
    portal.style.display = 'flex';
    portal.classList.remove('is-open', 'is-above');

    const rect = trigger.getBoundingClientRect ? trigger.getBoundingClientRect() : { left: 0, top: 0, bottom: 32, width: 140 };
    const minMenuWidth = variant === 'kanban' ? 148 : 168;
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 800;
    const menuWidth = Math.min(Math.max(rect.width, minMenuWidth), vw - 16);
    portal.style.width = `${Math.round(menuWidth)}px`;

    const menuHeight = Math.min(portal.scrollHeight || 220, 260);
    let left = rect.left;
    if (left + menuWidth > vw - 8) {
      left = Math.max(8, rect.right - menuWidth);
    }
    left = Math.max(8, left);

    let top = rect.bottom + 6;
    const fitsBelow = rect.bottom + 6 + menuHeight <= vh - 10;
    const fitsAbove = rect.top - 6 - menuHeight >= 10;
    if (!fitsBelow && fitsAbove) {
      top = rect.top - 6 - menuHeight;
      portal.classList.add('is-above');
    } else {
      top = Math.min(top, Math.max(8, vh - menuHeight - 8));
    }

    portal.style.left = `${Math.round(left)}px`;
    portal.style.top = `${Math.round(top)}px`;
    portal.style.visibility = 'visible';

    trigger.classList.add('is-open');
    trigger.setAttribute('aria-expanded', 'true');
    this._activeCustomSelect = { selectEl, trigger };

    const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (fn) => fn();
    raf(() => {
      if (this._activeCustomSelect && this._activeCustomSelect.selectEl === selectEl) {
        portal.classList.add('is-open');
      }
    });
  }

  closeCustomSelectMenu(restoreFocus = false) {
    if (!this._activeCustomSelect) return false;
    const { trigger } = this._activeCustomSelect;
    this._activeCustomSelect = null;

    if (trigger) {
      trigger.classList.remove('is-open');
      trigger.setAttribute('aria-expanded', 'false');
      if (restoreFocus && typeof trigger.focus === 'function') {
        trigger.focus();
      }
    }

    if (this._customSelectPortal) {
      this._customSelectPortal.classList.remove('is-open', 'is-above');
      this._customSelectPortal.style.display = 'none';
    }
    return true;
  }

  // --- Utilities ---
  hexToRgba(hex, alpha = 1) {
    if (!hex) return `rgba(82, 116, 91, ${alpha})`;
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    const num = parseInt(c, 16);
    return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
  }

  escapeHTML(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}

window.ui = new PlaneeUI();
