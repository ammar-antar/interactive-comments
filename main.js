let appData = { currentUser: {}, comments: [] };
let deleteId = null;

const commentsContainer = document.getElementById("comments-container");
const modal = document.getElementById("delete-modal");

// Load Data
async function init() {
  const localData = localStorage.getItem("fm-comments");
  if (localData) {
    appData = JSON.parse(localData);
  } else {
    const response = await fetch("./data.json");
    appData = await response.json();
    save();
  }
  render();
}

function save() {
  localStorage.setItem("fm-comments", JSON.stringify(appData));
}

// Render Comments
function render() {
  commentsContainer.innerHTML = "";
  document.querySelector(".current-user-img").src =
    appData.currentUser.image.png;

  appData.comments.forEach((comment) => {
    const commentEl = createCommentNode(comment);
    commentsContainer.appendChild(commentEl);

    if (comment.replies.length > 0) {
      const replyWrapper = document.createElement("div");
      replyWrapper.className = "reply-container";
      comment.replies.forEach((reply) => {
        replyWrapper.appendChild(createCommentNode(reply, comment.id));
      });
      commentsContainer.appendChild(replyWrapper);
    }
  });
}

// Build HTML for a single comment
function createCommentNode(data, parentId = null) {
  const isMe = data.user.username === appData.currentUser.username;
  const div = document.createElement("div");
  div.className = "card";
  div.id = `comment-${data.id}`;
  div.innerHTML = `
    <div class="score-box">
      <button onclick="changeScore(${data.id}, 1, ${parentId})">+</button>
      <span>${data.score}</span>
      <button onclick="changeScore(${data.id}, -1, ${parentId})">-</button>
    </div>
    <div class="content-wrapper">
      <div class="header">
        <div class="user-info">
          <img src="${data.user.image.png}" alt="">
          <span class="username">${data.user.username}</span>
          ${isMe ? '<span class="you-tag">you</span>' : ""}
          <span class="timestamp">${data.createdAt}</span>
        </div>
        ${
          isMe
            ? `
          <div style="display:flex; gap:15px;" class="action-btns">
            <button class="action-btn delete-btn" onclick="openModal(${data.id}, ${parentId})">Delete</button>
             <button class="action-btn edit-btn" onclick="toggleEdit(${data.id}, ${parentId})">Edit</button>
          </div>
        `
            : `
           <div style="display:flex; gap:10px;" class="action-btns">
            <img src="./images/icon-reply.svg">
            <button class="action-btn reply-btn" onclick="openReply(${data.id}, ${parentId})">Reply</button>
           </div>
          `
        }
      </div>
      <div class="comment-body" id="body-${data.id}">
      <p class="comment-text">
        ${data.replyingTo ? `<span class="replying-to">@${data.replyingTo}</span>` : ""} 
        ${data.content}
      </p>
      </div>
    </div>
  `;
  return div;
}
function toggleEdit(id, parentId) {
  const body = document.getElementById(`body-${id}`);
  if (body.querySelector("textarea")) {
    render(); 
    return;
  }
  // Find the current content from our data object
  let currentItem;
  if (parentId && parentId !== "null") {
    const parent = appData.comments.find((c) => c.id === parentId);
    currentItem = parent.replies.find((r) => r.id === id);
  } else {
    currentItem = appData.comments.find((c) => c.id === id);
  }

  // Replace the paragraph with a textarea and an Update button
  body.innerHTML = `
    <textarea class="edit-textarea" id="edit-input-${id}">${currentItem.content}</textarea>
    <div style="display: flex; justify-content: flex-end;">
      <button class="btn-primary" onclick="saveEdit(${id}, ${parentId})">UPDATE</button>
    </div>
  `;
}

function saveEdit(id, parentId) {
  const newContent = document.getElementById(`edit-input-${id}`).value;
  if (!newContent) return;

  // Update the data object
  if (parentId) {
    const parent = appData.comments.find((c) => c.id === parentId);
    const reply = parent.replies.find((r) => r.id === id);
    reply.content = newContent;
  } else {
    const comment = appData.comments.find((c) => c.id === id);
    comment.content = newContent;
  }

  save();
  render();
}
// Actions
function changeScore(id, amount, parentId) {
  let item;
  if (parentId) {
    const parent = appData.comments.find((c) => c.id === parentId);
    item = parent.replies.find((r) => r.id === id);
  } else {
    item = appData.comments.find((c) => c.id === id);
  }
  item.score += amount;
  save();
  render();
}

function openModal(id, parentId) {
  deleteId = { id, parentId };
  modal.classList.remove("hidden");
}

function openReply(id, parentId) {
  const existingBox = document.querySelector(".reply-input-wrapper");

  if (
    existingBox &&
    existingBox.previousElementSibling.id === `comment-${id}`
  ) {
    existingBox.remove();
    return;
  }
  if (existingBox) existingBox.remove();

  // Create the reply input UI
  const replyBox = document.createElement("div");
  replyBox.className = "card reply-input-wrapper";
  replyBox.innerHTML = `
    <img src="${appData.currentUser.image.png}" class="current-user-img">
    <textarea id="reply-text" placeholder="Add a reply..." rows="3"></textarea>
    <button class="btn-primary" onclick="submitReply(${id}, ${parentId})">REPLY</button>
  `;
  // Insert it after the clicked comment card
  const targetCard = document.getElementById(`comment-${id}`);
  targetCard.after(replyBox);
}

function submitReply(id, parentId) {
  const btn = document.querySelector(".btn-primary");
  const text = document.getElementById("reply-text").value;
  if (!text) return;

  const targetId = parentId ? parentId : id;
  const parentComment = appData.comments.find((c) => c.id === targetId);

  // Find who we are replying to
  const replyingToUser = parentId
    ? parentComment.replies.find((r) => r.id === id).user.username
    : parentComment.user.username;

  parentComment.replies.push({
    id: Date.now(),
    content: text,
    createdAt: "Just now",
    score: 0,
    replyingTo: replyingToUser,
    user: appData.currentUser,
  });

  save();
  render();
}

document.getElementById("confirm-delete").onclick = () => {
  if (deleteId.parentId) {
    const p = appData.comments.find((c) => c.id === deleteId.parentId);
    p.replies = p.replies.filter((r) => r.id !== deleteId.id);
  } else {
    appData.comments = appData.comments.filter((c) => c.id !== deleteId.id);
  }
  save();
  render();
  modal.classList.add("hidden");
};

document.getElementById("cancel-delete").onclick = () =>
  modal.classList.add("hidden");

document.getElementById("send-btn").onclick = () => {
  const text = document.getElementById("new-comment-text").value;
  if (!text) return;

  appData.comments.push({
    id: Date.now(),
    content: text,
    createdAt: "Just now",
    score: 0,
    user: appData.currentUser,
    replies: [],
  });
  document.getElementById("new-comment-text").value = "";
  save();
  render();
};

init();
