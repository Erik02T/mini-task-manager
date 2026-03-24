const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const loginBtn = document.getElementById("loginBtn");
const loginMessage = document.getElementById("loginMessage");

const taskInput = document.getElementById("taskInput");
const addTaskBtn = document.getElementById("addTaskBtn");
const taskList = document.getElementById("taskList");
const apiPanel = document.getElementById("apiPanel");

let token = null;
let tasks = [];
let nextId = 1;

function updateApiPanel(data) {
  apiPanel.textContent = JSON.stringify(data, null, 2);
}

function fakeLogin(requestBody) {
  const endpoint = "/login";
  const method = "POST";

  if (!requestBody.email || !requestBody.password) {
    return {
      status: 400,
      endpoint,
      method,
      response: { message: "Email e senha são obrigatórios." }
    };
  }

  const fakeToken = "fake-jwt-token-123";

  return {
    status: 200,
    endpoint,
    method,
    response: {
      message: "Login realizado com sucesso.",
      token: fakeToken
    }
  };
}

function isAuthenticated(headers) {
  return headers && headers.Authorization === `Bearer ${token}`;
}

function getTasks(headers) {
  const endpoint = "/tasks";
  const method = "GET";

  if (!isAuthenticated(headers)) {
    return {
      status: 401,
      endpoint,
      method,
      response: { message: "Token inválido ou ausente." }
    };
  }

  return {
    status: 200,
    endpoint,
    method,
    response: tasks
  };
}

function createTask(headers, body) {
  const endpoint = "/tasks";
  const method = "POST";

  if (!isAuthenticated(headers)) {
    return {
      status: 401,
      endpoint,
      method,
      response: { message: "Token inválido ou ausente." }
    };
  }

  if (!body.title || body.title.trim() === "") {
    return {
      status: 400,
      endpoint,
      method,
      response: { message: "O título da tarefa é obrigatório." }
    };
  }

  const newTask = {
    id: nextId++,
    title: body.title
  };

  tasks.push(newTask);

  return {
    status: 201,
    endpoint,
    method,
    response: newTask
  };
}

function deleteTask(headers, taskId) {
  const endpoint = `/tasks/${taskId}`;
  const method = "DELETE";

  if (!isAuthenticated(headers)) {
    return {
      status: 401,
      endpoint,
      method,
      response: { message: "Token inválido ou ausente." }
    };
  }

  const taskIndex = tasks.findIndex(task => task.id === taskId);

  if (taskIndex === -1) {
    return {
      status: 404,
      endpoint,
      method,
      response: { message: "Tarefa não encontrada." }
    };
  }

  tasks.splice(taskIndex, 1);

  return {
    status: 200,
    endpoint,
    method,
    response: { message: "Tarefa removida com sucesso." }
  };
}

function renderTasks() {
  taskList.innerHTML = "";

  const response = getTasks({
    Authorization: `Bearer ${token}`
  });

  updateApiPanel({
    request: {
      method: response.method,
      endpoint: response.endpoint,
      headers: {
        Authorization: `Bearer ${token}`
      }
    },
    status: response.status,
    response: response.response
  });

  if (response.status !== 200) return;

  response.response.forEach(task => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span>${task.title}</span>
      <button class="delete-btn" data-id="${task.id}">Excluir</button>
    `;
    taskList.appendChild(li);
  });

  document.querySelectorAll(".delete-btn").forEach(button => {
    button.addEventListener("click", (event) => {
      const id = Number(event.target.dataset.id);

      const response = deleteTask(
        { Authorization: `Bearer ${token}` },
        id
      );

      updateApiPanel({
        request: {
          method: response.method,
          endpoint: response.endpoint,
          headers: {
            Authorization: `Bearer ${token}`
          }
        },
        status: response.status,
        response: response.response
      });

      renderTasks();
    });
  });
}

loginBtn.addEventListener("click", () => {
  const body = {
    email: emailInput.value,
    password: passwordInput.value
  };

  const response = fakeLogin(body);

  updateApiPanel({
    request: {
      method: response.method,
      endpoint: response.endpoint,
      headers: {
        "Content-Type": "application/json"
      },
      body
    },
    status: response.status,
    response: response.response
  });

  if (response.status === 200) {
    token = response.response.token;
    loginMessage.textContent = "Login realizado com sucesso.";
  } else {
    loginMessage.textContent = response.response.message;
  }
});

addTaskBtn.addEventListener("click", () => {
  const body = {
    title: taskInput.value
  };

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };

  const response = createTask(headers, body);

  updateApiPanel({
    request: {
      method: response.method,
      endpoint: response.endpoint,
      headers,
      body
    },
    status: response.status,
    response: response.response
  });

  if (response.status === 201) {
    taskInput.value = "";
    renderTasks();
  }
});