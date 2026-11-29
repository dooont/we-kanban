    (() => {
      const STORAGE_KEY = 'fieldnotes-kanban-v1';
      const statuses = ['todo', 'doing', 'done'];
      const defaultTasks = [
        { id: 'welcome-1', title: 'Choose one thing to focus on', description: 'Drag a task between columns as your day takes shape.', priority: 'high', dueDate: '', status: 'todo' },
        { id: 'welcome-2', title: 'Make room for a proper break', description: 'A short pause counts as progress too.', priority: 'low', dueDate: '', status: 'todo' },
        { id: 'welcome-3', title: 'Set up your board', description: 'Add a task, edit this one, or clear these examples when you are ready.', priority: 'medium', dueDate: '', status: 'doing' },
      ];
      const elements = {
        dialog: document.getElementById('task-dialog'), form: document.getElementById('task-form'),
        title: document.getElementById('task-title'), description: document.getElementById('task-description'),
        priority: document.getElementById('task-priority'), dueDate: document.getElementById('task-date'),
        status: document.getElementById('task-status'), id: document.getElementById('task-id'),
        toast: document.getElementById('toast'),
      };
      let tasks = loadTasks();
      let draggedId = null;
      let toastTimer;

      function loadTasks() {
        try {
          const saved = localStorage.getItem(STORAGE_KEY);
          if (saved === null) return defaultTasks;
          const parsed = JSON.parse(saved);
          if (!Array.isArray(parsed)) return defaultTasks;
          return parsed.filter(task => task && typeof task.id === 'string' && typeof task.title === 'string' && statuses.includes(task.status));
        } catch (error) {
          return defaultTasks;
        }
      }

      function persist() {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
        } catch (error) {
          notify('Could not save board storage.');
        }
      }

      function escapeHtml(value) {
        return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
      }

      function formatDate(value) {
        if (!value) return '';
        const date = new Date(`${value}T00:00:00`);
        if (Number.isNaN(date.getTime())) return '';
        return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date);
      }

      function render() {
        for (const status of statuses) {
          const columnTasks = tasks.filter(task => task.status === status);
          document.getElementById(`count-${status}`).textContent = columnTasks.length;
          const list = document.getElementById(`list-${status}`);
          list.innerHTML = columnTasks.length ? columnTasks.map(task => {
            const overdue = task.dueDate && task.dueDate < new Date().toLocaleDateString('en-CA');
            const dateLabel = formatDate(task.dueDate);
            return `<article class="task-card" draggable="true" data-task-id="${escapeHtml(task.id)}" tabindex="0" aria-label="${escapeHtml(task.title)}. Drag to move between columns.">
              <div class="task-tools"><button class="mini-button edit" type="button" data-edit="${escapeHtml(task.id)}" aria-label="Edit ${escapeHtml(task.title)}" title="Edit">✎</button><button class="mini-button delete" type="button" data-delete="${escapeHtml(task.id)}" aria-label="Delete ${escapeHtml(task.title)}" title="Delete">×</button></div>
              <h3 class="task-title">${escapeHtml(task.title)}</h3>
              ${task.description ? `<p class="task-description">${escapeHtml(task.description)}</p>` : ''}
              <div class="task-footer"><div class="task-tags"><span class="tag priority-${escapeHtml(task.priority || 'medium')}">${escapeHtml((task.priority || 'medium').toUpperCase())}</span></div>${dateLabel ? `<span class="task-date${overdue && status !== 'done' ? ' overdue' : ''}">${overdue && status !== 'done' ? 'Overdue · ' : ''}${escapeHtml(dateLabel)}</span>` : ''}</div>
            </article>`;
          }).join('') : '<div class="empty">Nothing here for now</div>';
        }
        const done = tasks.filter(task => task.status === 'done').length;
        const open = tasks.length - done;
        const percent = tasks.length ? Math.round(done / tasks.length * 100) : 0;
        document.getElementById('open-count').textContent = open;
        document.getElementById('done-count').textContent = done;
        document.getElementById('progress-label').textContent = `${percent}%`;
        document.getElementById('progress-bar').style.width = `${percent}%`;
        document.getElementById('summary-message').textContent = tasks.length === 0 ? 'A fresh page.' : open === 0 ? 'That is a good day.' : done > 0 ? 'Nice work. Keep the rhythm.' : 'One thing at a time.';
      }

      function notify(message) {
        elements.toast.textContent = message;
        elements.toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => elements.toast.classList.remove('show'), 2200);
      }

      function openDialog(task, status = 'todo') {
        elements.form.reset();
        elements.id.value = task ? task.id : '';
        elements.title.value = task ? task.title : '';
        elements.description.value = task ? task.description || '' : '';
        elements.priority.value = task ? task.priority || 'medium' : 'medium';
        elements.dueDate.value = task ? task.dueDate || '' : '';
        elements.status.value = task ? task.status : status;
        document.getElementById('dialog-title').textContent = task ? 'Edit task' : 'Add a task';
        document.getElementById('save-task').textContent = task ? 'Save changes' : 'Save task';
        elements.dialog.showModal();
        requestAnimationFrame(() => elements.title.focus());
      }

      function updateClock() {
        const now = new Date();
        document.getElementById('clock').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(now);
        document.getElementById('today-label').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(now);
      }

      document.getElementById('new-task').addEventListener('click', () => openDialog());
      document.querySelectorAll('[data-add]').forEach(button => button.addEventListener('click', () => openDialog(null, button.dataset.add)));
      document.getElementById('close-dialog').addEventListener('click', () => elements.dialog.close());
      document.getElementById('cancel-dialog').addEventListener('click', () => elements.dialog.close());
      elements.form.addEventListener('submit', event => {
        event.preventDefault();
        const id = elements.id.value;
        const task = {
          id: id || (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`),
          title: elements.title.value.trim(), description: elements.description.value.trim(),
          priority: elements.priority.value, dueDate: elements.dueDate.value, status: elements.status.value,
        };
        if (!task.title) { elements.title.focus(); return; }
        if (id) tasks = tasks.map(existing => existing.id === id ? task : existing);
        else tasks.push(task);
        persist(); render(); elements.dialog.close(); notify(id ? 'Task updated.' : 'Task added.');
      });

      document.getElementById('board').addEventListener('click', event => {
        const editButton = event.target.closest('[data-edit]');
        const deleteButton = event.target.closest('[data-delete]');
        if (editButton) {
          const task = tasks.find(item => item.id === editButton.dataset.edit);
          if (task) openDialog(task);
        }
        if (deleteButton) {
          tasks = tasks.filter(item => item.id !== deleteButton.dataset.delete);
          persist(); render(); notify('Task deleted.');
        }
      });
      document.getElementById('board').addEventListener('dblclick', event => {
        const card = event.target.closest('[data-task-id]');
        if (!card || event.target.closest('button')) return;
        const task = tasks.find(item => item.id === card.dataset.taskId);
        if (task) openDialog(task);
      });
      document.getElementById('board').addEventListener('keydown', event => {
        const card = event.target.closest('[data-task-id]');
        if (card && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          const task = tasks.find(item => item.id === card.dataset.taskId);
          if (task) openDialog(task);
        }
      });
      document.getElementById('clear-done').addEventListener('click', () => {
        const completed = tasks.filter(task => task.status === 'done').length;
        if (!completed) { notify('No completed tasks to clear.'); return; }
        tasks = tasks.filter(task => task.status !== 'done');
        persist(); render(); notify(`${completed} completed ${completed === 1 ? 'task' : 'tasks'} cleared.`);
      });

      document.getElementById('board').addEventListener('dragstart', event => {
        const card = event.target.closest('[data-task-id]');
        if (!card) return;
        draggedId = card.dataset.taskId;
        card.classList.add('dragging');
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', draggedId);
      });
      document.getElementById('board').addEventListener('dragend', event => {
        const card = event.target.closest('[data-task-id]');
        if (card) card.classList.remove('dragging');
        document.querySelectorAll('.column.drag-over').forEach(column => column.classList.remove('drag-over'));
        draggedId = null;
      });
      document.querySelectorAll('.column').forEach(column => {
        column.addEventListener('dragover', event => { event.preventDefault(); column.classList.add('drag-over'); event.dataTransfer.dropEffect = 'move'; });
        column.addEventListener('dragleave', event => { if (!column.contains(event.relatedTarget)) column.classList.remove('drag-over'); });
        column.addEventListener('drop', event => {
          event.preventDefault();
          column.classList.remove('drag-over');
          const id = event.dataTransfer.getData('text/plain') || draggedId;
          const task = tasks.find(item => item.id === id);
          if (!task || !statuses.includes(column.dataset.status)) return;
          task.status = column.dataset.status;
          persist(); render();
        });
      });

      document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && elements.dialog.open) elements.dialog.close();
        if (event.key.toLowerCase() === 'n' && !elements.dialog.open && !/input|textarea|select/i.test(document.activeElement.tagName)) openDialog();
      });
      updateClock();
      setInterval(updateClock, 30000);
      render();
    })();

    function wallpaperColorToRgb(property) {
      if (!property || typeof property.value !== 'string') return null;
      const channels = property.value.trim().split(/\s+/).map(Number);
      if (channels.length !== 3 || channels.some(channel => !Number.isFinite(channel))) return null;
      return channels.map(channel => Math.ceil(Math.max(0, Math.min(1, channel)) * 255)).join(', ');
    }

    window.wallpaperPropertyListener = {
      applyUserProperties(properties) {
        const root = document.documentElement;
        const background = wallpaperColorToRgb(properties.backgroundcolor);
        const accent = wallpaperColorToRgb(properties.accentcolor);
        const card = wallpaperColorToRgb(properties.cardcolor);

        if (background) {
          root.style.setProperty('--canvas', `rgb(${background})`);
          root.style.setProperty('--canvas-rgb', background);
        }
        if (accent) {
          root.style.setProperty('--mint', `rgb(${accent})`);
          root.style.setProperty('--accent-rgb', accent);
        }
        if (card) {
          root.style.setProperty('--panel', `rgba(${card}, .88)`);
          root.style.setProperty('--panel-strong', `rgb(${card})`);
        }
      },
    };
