var contactsList = [];
var currentUploadedPhoto = "";
var contactModalInstance = null;
var pendingDeleteIndex = -1;

var avatarColors = ["#6d28d9", "#ea580c", "#0284c7", "#059669", "#db2777"];

document.addEventListener("DOMContentLoaded", function () {
  var savedData = localStorage.getItem("contactHubData");
  if (savedData) {
    contactsList = JSON.parse(savedData);
  }
  ensureBootstrapAlertHost();
  renderAll();
});

function ensureBootstrapAlertHost() {
  if (!document.getElementById("bsAlertContainer")) {
    var alertBox = document.createElement("div");
    alertBox.id = "bsAlertContainer";
    alertBox.className = "position-fixed top-0 end-0 p-3";
    alertBox.style.zIndex = "1090";
    alertBox.style.maxWidth = "420px";
    alertBox.style.width = "100%";
    document.body.appendChild(alertBox);
  }

  if (!document.getElementById("bsDeleteConfirmBar")) {
    var confirmBar = document.createElement("div");
    confirmBar.id = "bsDeleteConfirmBar";
    confirmBar.className =
      "d-none position-fixed bottom-0 start-50 translate-middle-x mb-3 px-3";
    confirmBar.style.zIndex = "1095";
    confirmBar.style.maxWidth = "520px";
    confirmBar.style.width = "100%";
    confirmBar.innerHTML =
      '<div class="alert alert-danger border shadow d-flex align-items-center justify-content-between gap-3 mb-0 rounded-3">' +
      '<div class="small" id="bsDeleteConfirmText">Are you sure you want to delete this contact?</div>' +
      '<div class="d-flex align-items-center gap-2 flex-shrink-0">' +
      '<button type="button" class="btn btn-sm btn-secondary" onclick="cancelDeleteContact()">Cancel</button>' +
      '<button type="button" class="btn btn-sm btn-danger" onclick="confirmDeleteContact()">Yes, delete it!</button>' +
      "</div>" +
      "</div>";
    document.body.appendChild(confirmBar);
  }
}

function showBsAlert(type, title, message) {
  ensureBootstrapAlertHost();
  var container = document.getElementById("bsAlertContainer");
  var alertId = "bsAlert_" + Date.now();

  var div = document.createElement("div");
  div.id = alertId;
  div.className =
    "alert alert-" +
    type +
    " alert-dismissible fade show shadow-sm border mb-2 rounded-3";
  div.setAttribute("role", "alert");
  div.innerHTML =
    '<strong class="me-1">' +
    title +
    ":</strong>" +
    "<span>" +
    message +
    "</span>" +
    '<button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close" onclick="removeAlertById(\'' +
    alertId +
    "')\"></button>";

  container.appendChild(div);

  setTimeout(function () {
    removeAlertById(alertId);
  }, 2500);
}

function removeAlertById(id) {
  var el = document.getElementById(id);
  if (el) {
    el.remove();
  }
}

function showContactModal() {
  var modalEl = document.getElementById("contactModal");
  if (typeof bootstrap !== "undefined") {
    var existingModal = bootstrap.Modal.getInstance(modalEl);
    if (existingModal) {
      existingModal.dispose();
    }
    contactModalInstance = new bootstrap.Modal(modalEl);
    contactModalInstance.show();
  } else {
    modalEl.classList.add("show");
    modalEl.style.display = "block";
    modalEl.style.backgroundColor = "rgba(0,0,0,0.5)";
  }
}

function closeContactModal() {
  var modalEl = document.getElementById("contactModal");
  if (typeof bootstrap !== "undefined") {
    var modalInstance = bootstrap.Modal.getInstance(modalEl);
    if (modalInstance) {
      modalInstance.hide();
    }
  } else {
    modalEl.classList.remove("show");
    modalEl.style.display = "none";
  }

  var backdrops = document.querySelectorAll(".modal-backdrop");
  for (var i = 0; i < backdrops.length; i++) {
    backdrops[i].remove();
  }
  document.body.classList.remove("modal-open");
  document.body.style.overflow = "";
}

function saveToStorage() {
  localStorage.setItem("contactHubData", JSON.stringify(contactsList));
}

function getInitials(name) {
  var parts = name.trim().split(" ");
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
}

function getAvatarColor(name) {
  var sum = 0;
  for (var i = 0; i < name.length; i++) {
    sum += name.charCodeAt(i);
  }
  return avatarColors[sum % avatarColors.length];
}

// Open Add Modal
function openAddModal() {
  document.getElementById("modalTitle").innerText = "Add New Contact";
  document.getElementById("editIndex").value = "-1";
  document.getElementById("contactForm").reset();
  currentUploadedPhoto = "";
  resetPhotoPreview();
  clearValidationMessages();
  showContactModal();
}

function openEditModal(index) {
  var contact = contactsList[index];
  document.getElementById("modalTitle").innerText = "Edit Contact";
  document.getElementById("editIndex").value = index;

  document.getElementById("fullName").value = contact.name;
  document.getElementById("phoneNumber").value = contact.phone;
  document.getElementById("emailAddress").value = contact.email;
  document.getElementById("address").value = contact.address;
  document.getElementById("group").value = contact.group;
  document.getElementById("notes").value = contact.notes;
  document.getElementById("isFavorite").checked = contact.favorite;
  document.getElementById("isEmergency").checked = contact.emergency;

  currentUploadedPhoto = contact.photo || "";
  if (currentUploadedPhoto) {
    showPhotoPreview(currentUploadedPhoto);
  } else {
    resetPhotoPreview();
  }

  clearValidationMessages();
  showContactModal();
}

function handlePhotoUpload(input) {
  if (input.files && input.files[0]) {
    var reader = new FileReader();
    reader.onload = function (e) {
      currentUploadedPhoto = e.target.result;
      showPhotoPreview(currentUploadedPhoto);
    };
    reader.readAsDataURL(input.files[0]);
  }
}

function showPhotoPreview(src) {
  var img = document.getElementById("photoPreviewImg");
  var icon = document.getElementById("defaultAvatarIcon");
  img.src = src;
  img.classList.remove("d-none");
  icon.classList.add("d-none");
}

function resetPhotoPreview() {
  var img = document.getElementById("photoPreviewImg");
  var icon = document.getElementById("defaultAvatarIcon");
  img.src = "";
  img.classList.add("d-none");
  icon.classList.remove("d-none");
}

function validateNameLive() {
  var nameVal = document.getElementById("fullName").value.trim();
  var nameRegex = /^[a-zA-Z\u0600-\u06FF\s]{2,50}$/;
  var errEl = document.getElementById("nameError");

  if (nameVal.length > 0 && !nameRegex.test(nameVal)) {
    errEl.classList.remove("d-none");
    return false;
  } else {
    errEl.classList.add("d-none");
    return true;
  }
}

function validatePhoneLive() {
  var phoneVal = document.getElementById("phoneNumber").value.trim();
  var egyptPhoneRegex = /^01[0125][0-9]{8}$/;
  var errEl = document.getElementById("phoneError");

  if (phoneVal.length > 0 && !egyptPhoneRegex.test(phoneVal)) {
    errEl.classList.remove("d-none");
    return false;
  } else {
    errEl.classList.add("d-none");
    return true;
  }
}

function clearValidationMessages() {
  document.getElementById("nameError").classList.add("d-none");
  document.getElementById("phoneError").classList.add("d-none");
}

function saveContact() {
  var name = document.getElementById("fullName").value.trim();
  var phone = document.getElementById("phoneNumber").value.trim();
  var email = document.getElementById("emailAddress").value.trim();
  var address = document.getElementById("address").value.trim();
  var group = document.getElementById("group").value;
  var notes = document.getElementById("notes").value.trim();
  var favorite = document.getElementById("isFavorite").checked;
  var emergency = document.getElementById("isEmergency").checked;
  var editIndex = parseInt(document.getElementById("editIndex").value);

  if (name === "") {
    showBsAlert(
      "danger",
      "Missing Name",
      "Please enter a name for the contact!",
    );
    return;
  }

  var nameRegex = /^[a-zA-Z\u0600-\u06FF\s]{2,50}$/;
  if (!nameRegex.test(name)) {
    showBsAlert(
      "danger",
      "Invalid Name",
      "Name should contain only letters and spaces (2–50 characters).",
    );
    return;
  }

  var egyptPhoneRegex = /^01[0125][0-9]{8}$/;
  if (phone === "" || !egyptPhoneRegex.test(phone)) {
    showBsAlert(
      "danger",
      "Invalid Phone Number",
      "Please enter a valid Egyptian phone number (e.g., 01012345678).",
    );
    return;
  }

  for (var i = 0; i < contactsList.length; i++) {
    if (i !== editIndex && contactsList[i].phone === phone) {
      showBsAlert(
        "danger",
        "Duplicate Phone Number",
        "A contact with this phone number already exists: " +
          contactsList[i].name,
      );
      return;
    }
  }

  var contactObj = {
    name: name,
    phone: phone,
    email: email,
    address: address,
    group: group,
    notes: notes,
    favorite: favorite,
    emergency: emergency,
    photo: currentUploadedPhoto,
  };

  if (editIndex === -1) {
    contactsList.push(contactObj);
    saveToStorage();
    closeContactModal();
    renderAll();
    showBsAlert("success", "Added!", "Contact has been added successfully.");
  } else {
    contactsList[editIndex] = contactObj;
    saveToStorage();
    closeContactModal();
    renderAll();
    showBsAlert(
      "success",
      "Updated!",
      "Contact has been updated successfully.",
    );
  }
}

function toggleFavorite(index) {
  contactsList[index].favorite = !contactsList[index].favorite;
  saveToStorage();
  renderAll();
}

function toggleEmergency(index) {
  contactsList[index].emergency = !contactsList[index].emergency;
  saveToStorage();
  renderAll();
}

function deleteContact(index) {
  ensureBootstrapAlertHost();
  pendingDeleteIndex = index;
  var contactName = contactsList[index].name;
  document.getElementById("bsDeleteConfirmText").innerText =
    "Are you sure you want to delete " +
    contactName +
    "? This action cannot be undone.";
  document.getElementById("bsDeleteConfirmBar").classList.remove("d-none");
}

function cancelDeleteContact() {
  pendingDeleteIndex = -1;
  var bar = document.getElementById("bsDeleteConfirmBar");
  if (bar) {
    bar.classList.add("d-none");
  }
}

function confirmDeleteContact() {
  if (pendingDeleteIndex === -1) return;
  contactsList.splice(pendingDeleteIndex, 1);
  pendingDeleteIndex = -1;
  cancelDeleteContact();
  saveToStorage();
  renderAll();
  showBsAlert("success", "Deleted!", "Contact has been deleted.");
}

function searchContacts() {
  var query = document.getElementById("searchInput").value.toLowerCase().trim();
  renderContactsGrid(query);
}

function renderAll() {
  var query = document.getElementById("searchInput").value.toLowerCase().trim();
  updateCounters();
  renderContactsGrid(query);
  renderSidebarLists();
}

function updateCounters() {
  var total = contactsList.length;
  var favCount = 0;
  var emgCount = 0;

  for (var i = 0; i < contactsList.length; i++) {
    if (contactsList[i].favorite) favCount++;
    if (contactsList[i].emergency) emgCount++;
  }

  document.getElementById("totalCount").innerText = total;
  document.getElementById("favoritesCount").innerText = favCount;
  document.getElementById("emergencyCount").innerText = emgCount;
  document.getElementById("contactsSubtitle").innerText =
    "Manage and organize your " + total + " contacts";
}

function renderContactsGrid(searchQuery) {
  var container = document.getElementById("contactsContainer");
  var html = "";
  var matchCount = 0;

  for (var i = 0; i < contactsList.length; i++) {
    var c = contactsList[i];

    if (searchQuery !== "") {
      var matchName = c.name.toLowerCase().indexOf(searchQuery) !== -1;
      var matchPhone = c.phone.toLowerCase().indexOf(searchQuery) !== -1;
      var matchEmail = c.email.toLowerCase().indexOf(searchQuery) !== -1;
      if (!matchName && !matchPhone && !matchEmail) {
        continue;
      }
    }

    matchCount++;
    var bgColor = getAvatarColor(c.name);
    var initials = getInitials(c.name);

    var avatarInner = c.photo
      ? '<img src="' +
        c.photo +
        '" alt="' +
        c.name +
        '" class="w-100 h-100 object-fit-cover rounded-3">'
      : initials;

    var starBadge = c.favorite
      ? '<span class="avatar-badge badge-star"><i class="fa-solid fa-star"></i></span>'
      : "";
    var heartBadge = c.emergency
      ? '<span class="avatar-badge badge-heart"><i class="fa-solid fa-heart-pulse"></i></span>'
      : "";

    var emailHtml = c.email
      ? '<div class="d-flex align-items-center gap-2 text-muted small mb-2">' +
        '<span class="badge bg-primary-subtle text-primary p-1"><i class="fa-solid fa-envelope"></i></span>' +
        '<span class="text-truncate">' +
        c.email +
        "</span>" +
        "</div>"
      : "";

    var addressHtml = c.address
      ? '<div class="d-flex align-items-center gap-2 text-muted small mb-2">' +
        '<span class="badge bg-success-subtle text-success p-1"><i class="fa-solid fa-location-dot"></i></span>' +
        '<span class="text-truncate">' +
        c.address +
        "</span>" +
        "</div>"
      : "";

    var groupTag = c.group
      ? '<span class="group-pill group-' + c.group + '">' + c.group + "</span>"
      : "";
    var emergencyTag = c.emergency
      ? '<span class="emergency-pill"><i class="fa-solid fa-heart-pulse"></i> Emergency</span>'
      : "";

    var mailBtn = c.email
      ? '<a href="mailto:' +
        c.email +
        '" class="action-btn action-mail" title="Send Email"><i class="fa-solid fa-envelope"></i></a>'
      : '<button type="button" class="action-btn action-mail opacity-50" disabled title="No Email"><i class="fa-solid fa-envelope"></i></button>';

    var favIconClass = c.favorite
      ? "fa-solid fa-star text-warning"
      : "fa-regular fa-star";
    var emgIconClass = c.emergency
      ? "fa-solid fa-heart-pulse text-danger"
      : "fa-regular fa-heart";

    html +=
      '<div class="col-12 col-md-6">' +
      '<div class="contact-card p-3 h-100 d-flex flex-column justify-content-between">' +
      "<div>" +
      '<div class="d-flex align-items-center gap-3 mb-3">' +
      '<div class="avatar-box d-flex align-items-center justify-content-center" style="background-color:' +
      bgColor +
      ';">' +
      avatarInner +
      starBadge +
      heartBadge +
      "</div>" +
      '<div class="overflow-hidden">' +
      '<h6 class="fw-bold mb-1 text-truncate">' +
      c.name +
      "</h6>" +
      '<div class="d-flex align-items-center gap-2 text-muted small">' +
      '<span class="badge bg-primary-subtle text-primary p-1"><i class="fa-solid fa-phone"></i></span>' +
      "<span>" +
      c.phone +
      "</span>" +
      "</div>" +
      "</div>" +
      "</div>" +
      emailHtml +
      addressHtml +
      '<div class="d-flex flex-wrap gap-2 mt-2 mb-3">' +
      groupTag +
      emergencyTag +
      "</div>" +
      "</div>" +
      '<div class="pt-2 border-top d-flex align-items-center justify-content-between">' +
      '<div class="d-flex align-items-center gap-2">' +
      '<a href="tel:' +
      c.phone +
      '" class="action-btn action-call" title="Call"><i class="fa-solid fa-phone"></i></a>' +
      mailBtn +
      "</div>" +
      '<div class="d-flex align-items-center gap-1">' +
      '<button type="button" class="action-btn" onclick="toggleFavorite(' +
      i +
      ')" title="Favorite"><i class="' +
      favIconClass +
      '"></i></button>' +
      '<button type="button" class="action-btn" onclick="toggleEmergency(' +
      i +
      ')" title="Emergency"><i class="' +
      emgIconClass +
      '"></i></button>' +
      '<button type="button" class="action-btn" onclick="openEditModal(' +
      i +
      ')" title="Edit"><i class="fa-solid fa-pen"></i></button>' +
      '<button type="button" class="action-btn" onclick="deleteContact(' +
      i +
      ')" title="Delete"><i class="fa-solid fa-trash"></i></button>' +
      "</div>" +
      "</div>" +
      "</div>" +
      "</div>";
  }

  if (matchCount === 0) {
    html =
      '<div class="col-12 empty-state-box py-5 text-center">' +
      '<div class="empty-state-icon mx-auto mb-3 d-flex align-items-center justify-content-center">' +
      '<i class="fa-solid fa-address-book fs-4"></i>' +
      "</div>" +
      '<p class="fw-medium text-secondary mb-1" style="font-size: 0.92rem;">No contacts found</p>' +
      '<p class="text-muted mb-0" style="font-size: 0.78rem;">Click "Add Contact" to get started</p>' +
      "</div>";
  }

  container.innerHTML = html;
}

function renderSidebarLists() {
  var favContainer = document.getElementById("favoritesList");
  var emgContainer = document.getElementById("emergencyList");
  var favHtml = "";
  var emgHtml = "";

  for (var i = 0; i < contactsList.length; i++) {
    var c = contactsList[i];
    var bgColor = getAvatarColor(c.name);
    var initials = getInitials(c.name);
    var avatarInner = c.photo
      ? '<img src="' +
        c.photo +
        '" alt="' +
        c.name +
        '" class="w-100 h-100 object-fit-cover rounded-3">'
      : initials;

    if (c.favorite) {
      favHtml +=
        '<div class="d-flex align-items-center justify-content-between p-2 rounded-3 bg-light mb-2">' +
        '<div class="d-flex align-items-center gap-2 overflow-hidden">' +
        '<div class="mini-avatar d-flex align-items-center justify-content-center" style="background-color:' +
        bgColor +
        ';">' +
        avatarInner +
        "</div>" +
        '<div class="overflow-hidden">' +
        '<h6 class="fw-semibold mb-0 small text-truncate">' +
        c.name +
        "</h6>" +
        '<small class="text-muted d-block" style="font-size: 0.72rem;">' +
        c.phone +
        "</small>" +
        "</div>" +
        "</div>" +
        '<a href="tel:' +
        c.phone +
        '" class="action-btn action-call" title="Call"><i class="fa-solid fa-phone small"></i></a>' +
        "</div>";
    }

    if (c.emergency) {
      emgHtml +=
        '<div class="d-flex align-items-center justify-content-between p-2 rounded-3 bg-light mb-2">' +
        '<div class="d-flex align-items-center gap-2 overflow-hidden">' +
        '<div class="mini-avatar d-flex align-items-center justify-content-center" style="background-color:' +
        bgColor +
        ';">' +
        avatarInner +
        "</div>" +
        '<div class="overflow-hidden">' +
        '<h6 class="fw-semibold mb-0 small text-truncate">' +
        c.name +
        "</h6>" +
        '<small class="text-muted d-block" style="font-size: 0.72rem;">' +
        c.phone +
        "</small>" +
        "</div>" +
        "</div>" +
        '<a href="tel:' +
        c.phone +
        '" class="action-btn bg-danger-subtle text-danger" title="Urgent Call"><i class="fa-solid fa-phone small"></i></a>' +
        "</div>";
    }
  }

  favContainer.innerHTML =
    favHtml ||
    '<p class="text-muted text-center small my-3">No favorites yet</p>';
  emgContainer.innerHTML =
    emgHtml ||
    '<p class="text-muted text-center small my-3">No emergency contacts</p>';
}
