// Get saved parcels from browser storage, or start with an empty list
let parcels = JSON.parse(localStorage.getItem("campusdrop_parcels")) || [];

// Helper to save the list back to browser storage
function saveParcels() {
    localStorage.setItem("campusdrop_parcels", JSON.stringify(parcels));
}

// 1. Page Navigation (switching tabs)
let navButtons = document.querySelectorAll("nav button");
let pages = document.querySelectorAll(".page");

function showPage(pageId) {
    for (let i = 0; i < pages.length; i++) {
        pages[i].classList.remove("active");
    }
    for (let i = 0; i < navButtons.length; i++) {
        navButtons[i].classList.remove("active");
        if (navButtons[i].getAttribute("data-page") === pageId) {
            navButtons[i].classList.add("active");
        }
    }
    document.getElementById(pageId).classList.add("active");
    updateScreen();
}

for (let i = 0; i < navButtons.length; i++) {
    navButtons[i].addEventListener("click", function () {
        let target = this.getAttribute("data-page");
        showPage(target);
    });
}

let goBtn = document.querySelector("[data-go]");
goBtn.addEventListener("click", function () {
    showPage(this.getAttribute("data-go"));
});

// 2. Register a new parcel
let parcelForm = document.getElementById("parcelForm");

parcelForm.addEventListener("submit", function (event) {
    event.preventDefault();

    let newId = "CD-" + (1001 + parcels.length);

    let newParcel = {
        id: newId,
        direction: document.getElementById("direction").value,
        courier: document.getElementById("courier").value,
        item: document.getElementById("item").value,
        awb: document.getElementById("awb").value || "N/A",
        person: document.getElementById("person").value,
        enrollment: document.getElementById("enrollment").value.trim(),
        location: document.getElementById("location").value || "Main Gate",
        status: "Awaiting collection",
    };

    parcels.push(newParcel);
    saveParcels();
    parcelForm.reset();

    alert("Parcel saved! ID is: " + newId);
    showPage("dashboard");
});

// 3. Track a parcel
let trackForm = document.getElementById("trackForm");

trackForm.addEventListener("submit", function (event) {
    event.preventDefault();
    let query = document
        .getElementById("trackInput")
        .value.trim()
        .toLowerCase();
    let resultBox = document.getElementById("trackResult");
    let found = null;

    for (let i = 0; i < parcels.length; i++) {
        if (
            parcels[i].id.toLowerCase() === query ||
            parcels[i].awb.toLowerCase() === query
        ) {
            found = parcels[i];
            break;
        }
    }

    if (found) {
        resultBox.innerHTML =
            "<strong>" +
            found.id +
            " — " +
            found.status +
            "</strong><br><br>" +
            "Recipient: " +
            found.person +
            " (" +
            (found.enrollment || "N/A") +
            ")<br>" +
            "Courier: " +
            found.courier +
            " | AWB: " +
            found.awb +
            "<br>" +
            "Direction: " +
            found.direction +
            " | Location: " +
            found.location;
    } else {
        resultBox.innerHTML = "No parcel found matching that ID or AWB.";
    }
});

// 4. Manage page actions (Complete + Email Notification & Delete)
function markCompleted(index) {
    let p = parcels[index];
    p.status = "Completed";
    saveParcels();
    updateScreen();

    if (p.enrollment !== "") {
        let studentEmail = p.enrollment.toLowerCase() + "@bennett.edu.in";

        // Data sent to your EmailJS template
        let emailParams = {
            to_email: studentEmail,
            to_name: p.person,
            item_name: p.item,
            parcel_id: p.id,
            courier: p.courier,
            awb: p.awb,
            location: p.location,
        };

        emailjs.send("service_llabvet", "template_o05x11m", emailParams).then(
            function () {
                alert("Parcel completed & email sent to " + studentEmail);
            },
            function (error) {
                alert(
                    "Parcel completed, but email failed: " +
                        JSON.stringify(error),
                );
            },
        );
    } else {
        alert("Parcel marked completed (no enrollment number saved to email).");
    }
}

function deleteParcel(index) {
    parcels.splice(index, 1);
    saveParcels();
    updateScreen();
}

document.getElementById("search").addEventListener("input", function () {
    updateManageTable();
});

// 5. Update Dashboard and Manage Table
function updateScreen() {
    let totalCount = parcels.length;
    let pendingCount = 0;
    let completedCount = 0;

    for (let i = 0; i < parcels.length; i++) {
        if (parcels[i].status === "Completed") {
            completedCount++;
        } else {
            pendingCount++;
        }
    }

    document.getElementById("total").textContent = totalCount;
    document.getElementById("pending").textContent = pendingCount;
    document.getElementById("completed").textContent = completedCount;

    let recentBox = document.getElementById("recent");
    if (parcels.length === 0) {
        recentBox.innerHTML = "No parcels registered yet.";
    } else {
        recentBox.innerHTML = "";
        let start = parcels.length - 1;
        let stop = Math.max(0, parcels.length - 5);

        for (let i = start; i >= stop; i--) {
            let p = parcels[i];
            recentBox.innerHTML +=
                '<div class="row">' +
                "<div><strong>" +
                p.id +
                "</strong> · " +
                p.person +
                ' <span class="muted">(' +
                p.courier +
                ")</span></div>" +
                '<div class="muted">' +
                p.status +
                "</div>" +
                "</div>";
        }
    }

    updateManageTable();
}

function updateManageTable() {
    let rowsBody = document.getElementById("rows");
    let emptyMsg = document.getElementById("empty");
    let filter = document.getElementById("search").value.toLowerCase();

    rowsBody.innerHTML = "";
    let visibleCount = 0;

    for (let i = 0; i < parcels.length; i++) {
        let p = parcels[i];
        let textToSearch = (
            p.id +
            " " +
            p.person +
            " " +
            p.awb +
            " " +
            p.courier
        ).toLowerCase();

        if (textToSearch.includes(filter)) {
            visibleCount++;
            let completeBtn = "";

            if (p.status !== "Completed") {
                completeBtn =
                    '<button class="action" onclick="markCompleted(' +
                    i +
                    ')">Complete</button>';
            }

            rowsBody.innerHTML +=
                "<tr>" +
                "<td><strong>" +
                p.id +
                "</strong></td>" +
                "<td>" +
                p.person +
                '<br><span class="muted">' +
                p.courier +
                "</span></td>" +
                "<td>" +
                p.direction +
                "</td>" +
                "<td>" +
                p.status +
                "</td>" +
                "<td>" +
                completeBtn +
                '<button class="action" onclick="deleteParcel(' +
                i +
                ')">Delete</button></td>' +
                "</tr>";
        }
    }

    if (visibleCount === 0) {
        emptyMsg.style.display = "block";
    } else {
        emptyMsg.style.display = "none";
    }
}

updateScreen();
