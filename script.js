// ============================================
// DOM ELEMENT REFERENCES
// ============================================

const taskInput = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const errorMsg = document.getElementById('errorMsg');
const taskCount = document.getElementById('taskCount');
const clearAllBtn = document.getElementById('clearAllBtn');
const emptyState = document.getElementById('emptyState');
const container = document.querySelector('.container');

// ============================================
// TASK DATA ARRAY & LOCAL STORAGE
// ============================================

let tasks = [];

/**
 * Load tasks from localStorage when the page first opens.
 */
function loadTasks() {
    const storedTasks = localStorage.getItem('todoTasks');
    if (storedTasks) {
        tasks = JSON.parse(storedTasks);
    }
    renderAllTasks();
}

/**
 * Save the current tasks array to localStorage.
 */
function saveTasks() {
    localStorage.setItem('todoTasks', JSON.stringify(tasks));
}

// ============================================
// RENDER ALL TASKS WITH STAGGERED ANIMATION
// ============================================

/**
 * Clear and re-render every task with a staggered entrance delay.
 */
function renderAllTasks() {
    taskList.innerHTML = '';

    tasks.forEach(function (task, index) {
        createTaskElement(task, index);
    });

    updateTaskCount();
}

// ============================================
// CREATE A SINGLE TASK ELEMENT
// ============================================

/**
 * Creates a list item for a single task and appends it.
 * @param {object} task  - Task object with 'text' property
 * @param {number} index - Position in the tasks array
 */
function createTaskElement(task, index) {
    const li = document.createElement('li');
    li.classList.add('task-item');
    li.setAttribute('data-index', index);

    // Staggered animation delay so tasks cascade in
    li.style.animationDelay = `${index * 0.06}s`;

    li.innerHTML = `
        <span class="task-number">${index + 1}</span>
        <span class="task-text">${escapeHTML(task.text)}</span>
        <div class="task-actions">
            <button class="edit-btn" title="Edit" onclick="editTask(${index})">
                ✏️
            </button>
            <button class="delete-btn" title="Delete" onclick="deleteTask(${index})">
                🗑️
            </button>
        </div>
    `;

    taskList.appendChild(li);
}

// ============================================
// ADD A NEW TASK
// ============================================

function addTask() {
    const taskText = taskInput.value.trim();

    // -- Validation: empty input --
    if (taskText === '') {
        showError('Please enter a task before adding!');
        taskInput.focus();
        return;
    }

    // -- Validation: duplicate check --
    const duplicate = tasks.some(
        (task) => task.text.toLowerCase() === taskText.toLowerCase()
    );
    if (duplicate) {
        showError('This task already exists!');
        taskInput.focus();
        return;
    }

    // Create new task object
    const newTask = {
        text: taskText,
        createdAt: Date.now()
    };

    tasks.push(newTask);
    saveTasks();

    // Instead of full re-render, append only the new task with a bounce
    const index = tasks.length - 1;
    const li = document.createElement('li');
    li.classList.add('task-item', 'just-added');
    li.setAttribute('data-index', index);

    li.innerHTML = `
        <span class="task-number">${index + 1}</span>
        <span class="task-text">${escapeHTML(newTask.text)}</span>
        <div class="task-actions">
            <button class="edit-btn" title="Edit" onclick="editTask(${index})">
                ✏️
            </button>
            <button class="delete-btn" title="Delete" onclick="deleteTask(${index})">
                🗑️
            </button>
        </div>
    `;

    taskList.appendChild(li);

    // Remove the animation class after it finishes
    li.addEventListener('animationend', function () {
        li.classList.remove('just-added');
    }, { once: true });

    // Update counter with pop animation
    updateTaskCount();

    // Success flash on container
    container.classList.add('success-flash');
    setTimeout(() => container.classList.remove('success-flash'), 600);

    // Spawn mini confetti celebration
    spawnConfetti();

    // Clear input
    taskInput.value = '';
    clearError();
    taskInput.focus();
}

// ============================================
// EDIT AN EXISTING TASK
// ============================================

function editTask(index) {
    const taskItem = taskList.querySelector(`[data-index="${index}"]`);
    const taskTextSpan = taskItem.querySelector('.task-text');
    const taskNumber = taskItem.querySelector('.task-number');
    const taskActions = taskItem.querySelector('.task-actions');
    const currentText = tasks[index].text;

    // Mark item as editing
    taskItem.classList.add('editing');

    // Remove text span (keep number)
    taskTextSpan.remove();

    // Create editable input
    const editInput = document.createElement('input');
    editInput.type = 'text';
    editInput.classList.add('edit-input');
    editInput.value = currentText;
    editInput.maxLength = 150;

    // Insert input after the number badge
    taskItem.insertBefore(editInput, taskActions);

    // Replace action buttons
    taskActions.innerHTML = `
        <button class="save-btn" title="Save" onclick="saveEdit(${index})">
            ✅
        </button>
        <button class="cancel-btn" title="Cancel" onclick="cancelEdit()">
            ↩️
        </button>
    `;

    // Focus and select text
    editInput.focus();
    editInput.select();

    // Keyboard shortcuts
    editInput.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') saveEdit(index);
        if (event.key === 'Escape') cancelEdit();
    });
}

// ============================================
// SAVE EDITED TASK
// ============================================

function saveEdit(index) {
    const taskItem = taskList.querySelector(`[data-index="${index}"]`);
    const editInput = taskItem.querySelector('.edit-input');
    const newText = editInput.value.trim();

    // Validate
    if (newText === '') {
        showError('Task cannot be empty!');
        editInput.focus();
        return;
    }

    // Duplicate check (exclude self)
    const duplicate = tasks.some(
        (task, i) => i !== index && task.text.toLowerCase() === newText.toLowerCase()
    );
    if (duplicate) {
        showError('This task already exists!');
        editInput.focus();
        return;
    }

    // Update
    tasks[index].text = newText;
    saveTasks();
    renderAllTasks();
    clearError();

    // Brief success flash
    container.classList.add('success-flash');
    setTimeout(() => container.classList.remove('success-flash'), 600);
}

// ============================================
// CANCEL EDIT
// ============================================

function cancelEdit() {
    renderAllTasks();
    clearError();
}

// ============================================
// DELETE A TASK
// ============================================

function deleteTask(index) {
    const taskItem = taskList.querySelector(`[data-index="${index}"]`);

    // Play the remove animation
    taskItem.classList.add('removing');

    // After animation ends, remove from data and re-render
    taskItem.addEventListener('animationend', function () {
        tasks.splice(index, 1);
        saveTasks();
        renderAllTasks();
    }, { once: true });
}

// ============================================
// CLEAR ALL TASKS
// ============================================

function clearAllTasks() {
    if (!confirm('Are you sure you want to delete all tasks?')) return;

    // Animate each task out with staggered timing
    const items = taskList.querySelectorAll('.task-item');
    items.forEach(function (item, i) {
        item.style.animationDelay = `${i * 0.05}s`;
        item.classList.add('clearing');
    });

    // After all animations finish, clear data
    const totalDelay = items.length * 50 + 400;
    setTimeout(function () {
        tasks = [];
        saveTasks();
        renderAllTasks();
    }, totalDelay);
}

// ============================================
// UPDATE TASK COUNT WITH POP ANIMATION
// ============================================

function updateTaskCount() {
    const count = tasks.length;

    // Update text
    if (count === 0) {
        taskCount.textContent = '0 tasks';
    } else if (count === 1) {
        taskCount.textContent = '1 task';
    } else {
        taskCount.textContent = `${count} tasks`;
    }

    // Pop animation on the counter
    taskCount.classList.remove('pop');
    // Force reflow so the animation replays
    void taskCount.offsetWidth;
    taskCount.classList.add('pop');

    // Show/hide Clear All button
    clearAllBtn.style.display = count > 1 ? 'inline-flex' : 'none';

    // Show/hide empty state
    if (count === 0) {
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');
    }
}

// ============================================
// ERROR HANDLING WITH ANIMATIONS
// ============================================

function showError(message) {
    errorMsg.textContent = message;

    // Shake the error text
    errorMsg.classList.remove('shake');
    void errorMsg.offsetWidth;
    errorMsg.classList.add('shake');

    // Shake the input field
    taskInput.classList.remove('input-error');
    void taskInput.offsetWidth;
    taskInput.classList.add('input-error');

    // Remove error styling after animation
    setTimeout(function () {
        taskInput.classList.remove('input-error');
    }, 1500);
}

function clearError() {
    errorMsg.textContent = '';
    errorMsg.classList.remove('shake');
}

// ============================================
// CONFETTI EFFECT (mini celebration)
// ============================================

/**
 * Spawns small colorful confetti particles from the add button
 * to celebrate adding a new task.
 */
function spawnConfetti() {
    const colors = ['#6c63ff', '#ff6b6b', '#51cf66', '#fcc419', '#3498db', '#e84393'];
    const btnRect = addBtn.getBoundingClientRect();
    const originX = btnRect.left + btnRect.width / 2;
    const originY = btnRect.top + btnRect.height / 2;

    for (let i = 0; i < 12; i++) {
        const confetti = document.createElement('div');
        confetti.classList.add('confetti');

        // Random color
        confetti.style.background = colors[Math.floor(Math.random() * colors.length)];

        // Random size
        const size = Math.random() * 8 + 5;
        confetti.style.width = size + 'px';
        confetti.style.height = size + 'px';

        // Random shape (circle or square)
        if (Math.random() > 0.5) {
            confetti.style.borderRadius = '50%';
        } else {
            confetti.style.borderRadius = '2px';
        }

        // Position at button center
        confetti.style.left = originX + 'px';
        confetti.style.top = originY + 'px';

        // Random direction using custom animation
        const angle = (Math.random() * 360) * (Math.PI / 180);
        const velocity = Math.random() * 80 + 40;
        const tx = Math.cos(angle) * velocity;
        const ty = Math.sin(angle) * velocity - 60; // bias upward

        confetti.style.setProperty('--tx', tx + 'px');
        confetti.style.setProperty('--ty', ty + 'px');
        confetti.style.animation = `confettiParticle ${Math.random() * 0.6 + 0.8}s ease-out forwards`;
        confetti.style.animationDelay = `${Math.random() * 0.1}s`;

        document.body.appendChild(confetti);

        // Clean up after animation
        setTimeout(() => confetti.remove(), 1500);
    }
}

// Add the confetti particle animation dynamically
// (Uses CSS custom properties for random directions)
const confettiStyle = document.createElement('style');
confettiStyle.textContent = `
    @keyframes confettiParticle {
        0% {
            opacity: 1;
            transform: translate(0, 0) rotate(0deg) scale(1);
        }
        100% {
            opacity: 0;
            transform: translate(var(--tx), var(--ty)) rotate(720deg) scale(0);
        }
    }
`;
document.head.appendChild(confettiStyle);

// ============================================
// RIPPLE EFFECT ON ADD BUTTON
// ============================================

addBtn.addEventListener('mousedown', function (e) {
    this.classList.remove('ripple');
    void this.offsetWidth;
    this.classList.add('ripple');

    setTimeout(() => this.classList.remove('ripple'), 600);
});

// ============================================
// SECURITY: ESCAPE HTML
// ============================================

function escapeHTML(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================
// EVENT LISTENERS
// ============================================

// Click Add button
addBtn.addEventListener('click', addTask);

// Press Enter to add task
taskInput.addEventListener('keydown', function (event) {
    if (event.key === 'Enter') {
        addTask();
    }
});

// Clear error when typing
taskInput.addEventListener('input', function () {
    if (errorMsg.textContent !== '') {
        clearError();
    }
});

// Clear All button
clearAllBtn.addEventListener('click', clearAllTasks);

// ============================================
// INITIALIZE APP
// ============================================

loadTasks();