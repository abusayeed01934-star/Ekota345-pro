// ==========================================
// Part 1: Firebase Import & Setup
// ==========================================
import { 
  ref, 
  onValue, 
  push, 
  set, 
  update, 
  remove 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

import { db } from "./firebase-config.js";

console.log("Ekota Samity App Ready");
// ==========================================
// Render Helpers for Members & Savings
// ==========================================
function renderMembers() {
  const memberList = document.getElementById("memberList");
  const savingMemberDropdown = document.getElementById("savingMember");
  const reportMemberDropdown = document.getElementById("reportMember");

  const memberIds = Object.keys(membersData || {});
  if (totalMemberEl) totalMemberEl.innerText = memberIds.length;

  const currentSavingSelect = savingMemberDropdown ? savingMemberDropdown.value : "";
  const currentReportSelect = reportMemberDropdown ? reportMemberDropdown.value : "";

  if (savingMemberDropdown) savingMemberDropdown.innerHTML = '<option value="">সদস্য নির্বাচন করুন</option>';
  if (reportMemberDropdown) reportMemberDropdown.innerHTML = '<option value="">সদস্য নির্বাচন করুন</option>';

  if (memberList) memberList.innerHTML = "";

  let savingsPerMember = {};
  Object.values(savingsData || {}).forEach(s => {
    if (s && s.memberId) {
      savingsPerMember[s.memberId] = (savingsPerMember[s.memberId] || 0) + Number(s.amount || 0);
    }
  });

  if (memberIds.length === 0) {
    if (memberList) memberList.innerHTML = "<p style='text-align:center;'>কোনো সদস্য পাওয়া যায়নি</p>";
    return;
  }

  // 🔍 সার্চ ফিল্টার
  const searchQuery = document.getElementById("searchMemberInput")?.value.toLowerCase() || "";

  const filteredMemberIds = memberIds.filter(id => {
    const m = membersData[id];
    return m && (
      (m.name && m.name.toLowerCase().includes(searchQuery)) || 
      (m.phone && m.phone.includes(searchQuery))
    );
  });

  if (filteredMemberIds.length === 0 && searchQuery !== "") {
    if (memberList) memberList.innerHTML = "<p style='text-align:center;'>কোনো সদস্য খুঁজে পাওয়া যায়নি</p>";
  }

  filteredMemberIds.forEach(id => {
    const data = membersData[id];
    if (!data) return;

    const totalSaved = savingsPerMember[id] || 0;
    const memberName = data.name || "নামহীন সদস্য";
    const memberPhone = data.phone || "N/A";
    const memberJoinDate = data.joinDate || "N/A";

    if (memberList) {
      memberList.innerHTML += `
        <div class="member-card">
          <div class="member-name">👤 ${memberName}</div>
          <div class="member-info">📞 ${memberPhone}</div>
          <div class="member-info">📅 যোগদান: ${memberJoinDate}</div>
          <div class="member-saving">💰 মোট সঞ্চয়: ৳${totalSaved}</div>
          <button class="edit-btn" onclick="window.editMember('${id}')">Edit</button>
          <button class="delete-btn" onclick="window.deleteMember('${id}')">Delete</button>
          <button class="edit-btn" style="background:#17a2b8; margin-top:5px;" onclick="window.printMemberTotalReceipt('${id}')">📄 সকল মাসের রসিদ</button>
        </div>
      `;
    }

    const optionHTML = `<option value="${id}">${memberName}</option>`;
    if (savingMemberDropdown) savingMemberDropdown.innerHTML += optionHTML;
    if (reportMemberDropdown) reportMemberDropdown.innerHTML += optionHTML;
  });

  if (savingMemberDropdown && currentSavingSelect) savingMemberDropdown.value = currentSavingSelect;
  if (reportMemberDropdown && currentReportSelect) reportMemberDropdown.value = currentReportSelect;
}

function renderSavings() {
  const savingList = document.getElementById("savingList");
  const monthTotal = document.getElementById("monthTotal");
  const filterMonth = document.getElementById("filterMonth");

  if (!savingList) return;

  const selectedMonth = filterMonth ? filterMonth.value : "";
  savingList.innerHTML = "";
  let total = 0;

  Object.keys(savingsData || {}).forEach(id => {
    const data = savingsData[id];
    if (!data) return;
    if (selectedMonth && data.month !== selectedMonth) return;

    const memberName = membersData[data.memberId]?.name || "অজানা সদস্য";
    total += Number(data.amount || 0);

    savingList.innerHTML += `
      <div class="member-card">
        <div class="member-name">👤 ${memberName}</div>
        <div class="member-info">📅 মাস: ${data.month || 'N/A'}</div>
        <div class="member-saving">💰 ৳${data.amount || 0}</div>
        <button class="edit-btn" onclick="window.editSaving('${id}', ${data.amount})">Edit</button>
        <button class="delete-btn" onclick="window.deleteSaving('${id}')">Delete</button>
        <button class="edit-btn" style="background:#6f42c1; margin-top: 5px;" onclick="window.printReceipt('${id}')">🖨️ রসিদ</button>
        <button class="edit-btn" style="background:#25D366; margin-top: 5px;" onclick="window.sendFreeWhatsApp('${membersData[data.memberId]?.phone}', 'একতা সমিতি: আপনার ${data.month} মাসের ৳${data.amount} সঞ্চয় জমা হয়েছে। ধন্যবাদ!')">💬 WhatsApp মেসেজ</button>
      </div>
    `;
  });

  if (monthTotal) monthTotal.innerHTML = "৳ " + total;
}

// ==========================================
// Part 2: Realtime Database Listeners
// ==========================================
onValue(ref(db, "members"), (snapshot) => {
  membersData = snapshot.exists() ? snapshot.val() : {};
  renderMembers();
  renderSavings();
});

onValue(ref(db, "savings"), (snapshot) => {
  savingsData = snapshot.exists() ? snapshot.val() : {};
  let total = 0;
  Object.values(savingsData).forEach(s => {
    if (s) total += Number(s.amount || 0);
  });
  if (totalSavingEl) totalSavingEl.innerHTML = "৳ " + total;
  netTotals.saving = total;
  calculateNetBalance();

  renderMembers();
  renderSavings();
});

if (totalIncomeEl || netBalanceEl) {
  onValue(ref(db, "income"), (snapshot) => {
    let total = 0;
    snapshot.forEach((child) => {
      total += Number(child.val().amount || 0);
    });
    if (totalIncomeEl) totalIncomeEl.innerHTML = "৳ " + total;
    netTotals.income = total;
    calculateNetBalance();
  });
}

if (totalExpenseEl || netBalanceEl) {
  onValue(ref(db, "expense"), (snapshot) => {
    let total = 0;
    snapshot.forEach((child) => {
      total += Number(child.val().amount || 0);
    });
    if (totalExpenseEl) totalExpenseEl.innerHTML = "৳ " + total;
    netTotals.expense = total;
    calculateNetBalance();
  });
}

if (totalLandEl) {
  onValue(ref(db, "land"), (snapshot) => {
    let total = 0;
    snapshot.forEach((child) => {
      total += Number(child.val().amount || 0);
    });
    totalLandEl.innerHTML = "৳ " + total;
  });
}

// ==========================================
// Part 3: Member Actions
// ==========================================
const addMemberBtn = document.getElementById("addMemberBtn");

if (addMemberBtn) {
  addMemberBtn.addEventListener("click", (e) => {
    e.preventDefault();
    const nameInput = document.getElementById("memberName");
    const phoneInput = document.getElementById("memberPhone");
    const name = nameInput ? nameInput.value.trim() : "";
    const phone = phoneInput ? phoneInput.value.trim() : "";

    if (!name || !phone) {
      alert("সদস্যের নাম এবং মোবাইল নম্বর দিন");
      return;
    }

    const newMember = push(ref(db, "members"));
    set(newMember, {
      name: name,
      phone: phone,
      joinDate: new Date().toLocaleDateString('bn-BD')
    })
    .then(() => {
      alert("সদস্য সফলভাবে যোগ হয়েছে!");
      if (nameInput) nameInput.value = "";
      if (phoneInput) phoneInput.value = "";
    })
    .catch((err) => alert("ত্রুটি: " + err.message));
  });
}

window.editMember = function(id) {
  const member = membersData[id];
  if (!member) return;

  const newName = prompt("নতুন নাম লিখুন:", member.name);
  const newPhone = prompt("নতুন মোবাইল নম্বর লিখুন:", member.phone);

  if (newName && newPhone) {
    update(ref(db, "members/" + id), {
      name: newName.trim(),
      phone: newPhone.trim()
    })
    .then(() => alert("সদস্যের তথ্য আপডেট হয়েছে"))
    .catch((err) => alert("ত্রুটি: " + err.message));
  }
};

window.deleteMember = function(id) {
  if (confirm("আপনি কি সত্যিই এই সদস্যকে ডিলিট করতে চান?")) {
    remove(ref(db, "members/" + id))
      .then(() => alert("সদস্য ডিলিট হয়েছে"))
      .catch((err) => alert("ত্রুটি: " + err.message));
  }
};

// ==========================================
// Part 4: Savings Actions
// ==========================================
const addSavingBtn = document.getElementById("addSavingBtn");
const filterMonth = document.getElementById("filterMonth");

if (addSavingBtn) {
  addSavingBtn.addEventListener("click", (e) => {
    e.preventDefault();
    const month = document.getElementById("savingMonth").value;
    const memberId = document.getElementById("savingMember").value;
    const amount = document.getElementById("savingAmount").value;

    if (!month || !memberId || !amount) {
      alert("সব তথ্য সঠিকভাবে দিন");
      return;
    }

    const newSaving = push(ref(db, "savings"));
    set(newSaving, {
      month: month,
      memberId: memberId,
      amount: Number(amount),
      date: new Date().toLocaleDateString('bn-BD')
    })
    .then(() => {
      alert("সঞ্চয় সফলভাবে যোগ হয়েছে");
      document.getElementById("savingAmount").value = "";
    })
    .catch((err) => alert("ত্রুটি: " + err.message));
  });
}

if (filterMonth) filterMonth.addEventListener("change", renderSavings);

window.editSaving = function(id, currentAmount) {
  const newAmount = prompt("নতুন সঞ্চয়ের পরিমাণ লিখুন:", currentAmount);

  if (newAmount && !isNaN(newAmount)) {
    update(ref(db, "savings/" + id), {
      amount: Number(newAmount)
    })
    .then(() => alert("সঞ্চয়ের পরিমাণ আপডেট হয়েছে"))
    .catch((err) => alert("ত্রুটি: " + err.message));
  }
};

window.deleteSaving = function(id) {
  if (confirm("সঞ্চয় ডিলিট করবেন?")) {
    remove(ref(db, "savings/" + id))
      .then(() => alert("সঞ্চয় ডিলিট হয়েছে"))
      .catch((err) => alert("ত্রুটি: " + err.message));
  }
};

// ==========================================
// Part 5: Income Actions
// ==========================================
const addIncomeBtn = document.getElementById("addIncomeBtn");
const incomeList = document.getElementById("incomeList");
const incomeTotal = document.getElementById("incomeTotal");

if (addIncomeBtn) {
  addIncomeBtn.addEventListener("click", (e) => {
    e.preventDefault();
    const title = document.getElementById("incomeTitle").value.trim();
    const amount = document.getElementById("incomeAmount").value;

    if (!title || !amount) {
      alert("সব তথ্য দিন");
      return;
    }

    const newIncome = push(ref(db, "income"));
    set(newIncome, {
      title: title,
      amount: Number(amount),
      date: new Date().toLocaleDateString('bn-BD')
    })
    .then(() => {
      alert("আয় যোগ হয়েছে");
      document.getElementById("incomeTitle").value = "";
      document.getElementById("incomeAmount").value = "";
    })
    .catch((err) => alert("ত্রুটি: " + err.message));
  });
}

if (incomeList) {
  onValue(ref(db, "income"), (snapshot) => {
    incomeList.innerHTML = "";
    let total = 0;

    snapshot.forEach((child) => {
      const data = child.val();
      const id = child.key;
      total += Number(data.amount || 0);

      incomeList.innerHTML += `
        <div class="member-card">
          <div class="member-name">📈 ${data.title}</div>
          <div class="member-saving">💰 ৳${data.amount}</div>
          <div class="member-info">📅 ${data.date}</div>
          <button class="edit-btn" onclick="window.editIncome('${id}', '${data.title}', ${data.amount})">Edit</button>
          <button class="delete-btn" onclick="window.deleteIncome('${id}')">Delete</button>
        </div>
      `;
    });

    if (incomeTotal) incomeTotal.innerHTML = "৳ " + total;
  });
}

window.editIncome = function(id, currentTitle, currentAmount) {
  const newTitle = prompt("নতুন বিবরণ লিখুন:", currentTitle);
  const newAmount = prompt("নতুন পরিমাণ লিখুন:", currentAmount);

  if (newTitle && newAmount) {
    update(ref(db, "income/" + id), {
      title: newTitle.trim(),
      amount: Number(newAmount)
    })
    .then(() => alert("আয়ের তথ্য আপডেট হয়েছে"))
    .catch((err) => alert("ত্রুটি: " + err.message));
  }
};

window.deleteIncome = function(id) {
  if (confirm("আয় ডিলিট করবেন?")) {
    remove(ref(db, "income/" + id))
      .then(() => alert("আয় ডিলিট হয়েছে"))
      .catch((err) => alert("ত্রুটি: " + err.message));
  }
};

// ==========================================
// Part 6: Expense Actions
// ==========================================
const addExpenseBtn = document.getElementById("addExpenseBtn");
const expenseList = document.getElementById("expenseList");
const expenseTotal = document.getElementById("expenseTotal");

if (addExpenseBtn) {
  addExpenseBtn.addEventListener("click", (e) => {
    e.preventDefault();
    const title = document.getElementById("expenseTitle").value.trim();
    const amount = document.getElementById("expenseAmount").value;

    if (!title || !amount) {
      alert("সব তথ্য দিন");
      return;
    }

    const newExpense = push(ref(db, "expense"));
    set(newExpense, {
      title: title,
      amount: Number(amount),
      date: new Date().toLocaleDateString('bn-BD')
    })
    .then(() => {
      alert("খরচ যোগ হয়েছে");
      document.getElementById("expenseTitle").value = "";
      document.getElementById("expenseAmount").value = "";
    })
    .catch((err) => alert("ত্রুটি: " + err.message));
  });
}

if (expenseList) {
  onValue(ref(db, "expense"), (snapshot) => {
    expenseList.innerHTML = "";
    let total = 0;

    snapshot.forEach((child) => {
      const data = child.val();
      const id = child.key;
      total += Number(data.amount || 0);

      expenseList.innerHTML += `
        <div class="member-card">
          <div class="member-name">💸 ${data.title}</div>
          <div class="member-saving">💰 ৳${data.amount}</div>
          <div class="member-info">📅 ${data.date}</div>
          <button class="edit-btn" onclick="window.editExpense('${id}', '${data.title}', ${data.amount})">Edit</button>
          <button class="delete-btn" onclick="window.deleteExpense('${id}')">Delete</button>
        </div>
      `;
    });

    if (expenseTotal) expenseTotal.innerHTML = "৳ " + total;
  });
}

window.editExpense = function(id, currentTitle, currentAmount) {
  const newTitle = prompt("নতুন বিবরণ লিখুন:", currentTitle);
  const newAmount = prompt("নতুন পরিমাণ লিখুন:", currentAmount);

  if (newTitle && newAmount) {
    update(ref(db, "expense/" + id), {
      title: newTitle.trim(),
      amount: Number(newAmount)
    })
    .then(() => alert("খরচের তথ্য আপডেট হয়েছে"))
    .catch((err) => alert("ত্রুটি: " + err.message));
  }
};

window.deleteExpense = function(id) {
  if (confirm("খরচ ডিলিট করবেন?")) {
    remove(ref(db, "expense/" + id))
      .then(() => alert("খরচ ডিলিট হয়েছে"))
      .catch((err) => alert("ত্রুটি: " + err.message));
  }
};

// ==========================================
// Part 7: Land Mortgage Actions
// ==========================================
const addLandBtn = document.getElementById("addLandBtn");
const landList = document.getElementById("landList");
const landTotal = document.getElementById("landTotal");

if (addLandBtn) {
  addLandBtn.addEventListener("click", (e) => {
    e.preventDefault();
    const name = document.getElementById("landName").value.trim();
    const phone = document.getElementById("landPhone").value.trim();
    const size = document.getElementById("landSize").value.trim();
    const amount = document.getElementById("landAmount").value;

    if (!name || !phone || !size || !amount) {
      alert("সব তথ্য দিন");
      return;
    }

    const newLand = push(ref(db, "land"));
    set(newLand, {
      name: name,
      phone: phone,
      size: size,
      amount: Number(amount),
      date: new Date().toLocaleDateString('bn-BD')
    })
    .then(() => {
      alert("জমি বন্ধক যোগ হয়েছে");
      document.getElementById("landName").value = "";
      document.getElementById("landPhone").value = "";
      document.getElementById("landSize").value = "";
      document.getElementById("landAmount").value = "";
    })
    .catch((err) => alert("ত্রুটি: " + err.message));
  });
}

if (landList) {
  onValue(ref(db, "land"), (snapshot) => {
    landList.innerHTML = "";
    let total = 0;

    snapshot.forEach((child) => {
      const data = child.val();
      const id = child.key;
      total += Number(data.amount || 0);

      landList.innerHTML += `
        <div class="member-card">
          <div class="member-name">🌳 ${data.name}</div>
          <div class="member-info">📞 ${data.phone}</div>
          <div class="member-info">📏 জমি: ${data.size}</div>
          <div class="member-saving">💰 ৳${data.amount}</div>
          <div class="member-info">📅 ${data.date}</div>
          <button class="edit-btn" onclick="window.editLand('${id}', '${data.name}', '${data.phone}', '${data.size}', ${data.amount})">Edit</button>
          <button class="delete-btn" onclick="window.deleteLand('${id}')">Delete</button>
        </div>
      `;
    });

    if (landTotal) landTotal.innerHTML = "৳ " + total;
  });
}

window.editLand = function(id, name, phone, size, amount) {
  const newName = prompt("নাম:", name);
  const newPhone = prompt("ফোন:", phone);
  const newSize = prompt("জমির পরিমাণ:", size);
  const newAmount = prompt("টাকার পরিমাণ:", amount);

  if (newName && newPhone && newSize && newAmount) {
    update(ref(db, "land/" + id), {
      name: newName.trim(),
      phone: newPhone.trim(),
      size: newSize.trim(),
      amount: Number(newAmount)
    })
    .then(() => alert("জমির তথ্য আপডেট হয়েছে"))
    .catch((err) => alert("ত্রুটি: " + err.message));
  }
};

window.deleteLand = function(id) {
  if (confirm("জমি বন্ধক ডিলিট করবেন?")) {
    remove(ref(db, "land/" + id))
      .then(() => alert("জমি বন্ধক ডিলিট হয়েছে"))
      .catch((err) => alert("ত্রুটি: " + err.message));
  }
};

// ==========================================
// Part 8: Report Feature & Print/PDF Export
// ==========================================
const showStatementBtn = document.getElementById("showStatementBtn");
const statementResult = document.getElementById("statementResult");
const reportSummary = document.getElementById("reportSummary");
const downloadPdfBtn = document.getElementById("downloadPdfBtn");

if (showStatementBtn) {
  showStatementBtn.addEventListener("click", (e) => {
    e.preventDefault();
    const memberId = document.getElementById("reportMember").value;

    if (!memberId) {
      alert("সদস্য নির্বাচন করুন");
      return;
    }

    const memberName = membersData[memberId]?.name || "অজানা সদস্য";

    onValue(ref(db, "savings"), (savingSnap) => {
      let totalSaving = 0;
      if (statementResult) statementResult.innerHTML = "";

      savingSnap.forEach((saving) => {
        const data = saving.val();
        if (data && data.memberId === memberId) {
          totalSaving += Number(data.amount || 0);
          if (statementResult) {
            statementResult.innerHTML += `
              <div class="member-card" style="border:1px solid #ccc; padding:10px; margin-bottom:8px; border-radius:5px;">
                <div class="member-info">📅 মাস: ${data.month}</div>
                <div class="member-saving">💰 ৳${data.amount}</div>
              </div>
            `;
          }
        }
      });

      if (reportSummary) {
        reportSummary.innerHTML = `
          <b>নাম:</b> ${memberName}<br><br>
          <b>মোট সঞ্চয়:</b> ৳${totalSaving}
        `;
      }
    }, { onlyOnce: true });
  });
}

if (downloadPdfBtn) {
  downloadPdfBtn.addEventListener("click", (e) => {
    e.preventDefault();
    const summaryText = reportSummary ? reportSummary.innerText.trim() : "";

    if (!summaryText || summaryText === "সদস্য নির্বাচন করুন") {
      alert("আগে একজন সদস্য নির্বাচন করে 'বিবরণী দেখুন' বাটনে ক্লিক করুন!");
      return;
    }

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("আপনার ব্রাউজারের Pop-up Block করা আছে! দয়া করে Pop-up Allow করুন।");
      return;
    }

    const reportContent = document.getElementById("pdfContent").innerHTML;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>সদস্য বিবরণী - একতা সমবায় সমিতি</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; color: #333; }
          h2 { text-align: center; color: #1a5276; }
          .report-box { border: 1px solid #aaa; padding: 15px; border-radius: 6px; margin-bottom: 15px; }
          .member-card { border: 1px solid #ddd; padding: 10px; margin-bottom: 8px; border-radius: 4px; }
        </style>
      </head>
      <body>
        <h2>একতা ঐক্য সমবায় সমিতি</h2>
        <h3 style="text-align:center;">সদস্য রিপোর্ট</h3>
        <hr>
        ${reportContent}
        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `);

    printWindow.document.close();
  });
}


// ==========================================
// Part 9: Committee Management Actions
// ==========================================
const saveCommitteeBtn = document.getElementById("saveCommitteeBtn");

if (saveCommitteeBtn) {
  saveCommitteeBtn.addEventListener("click", (e) => {
    e.preventDefault();
    const committeeData = {
      president: document.getElementById("president") ? document.getElementById("president").value.trim() : "",
      vicePresident: document.getElementById("vicePresident") ? document.getElementById("vicePresident").value.trim() : "",
      secretary: document.getElementById("secretary") ? document.getElementById("secretary").value.trim() : "",
      cashier: document.getElementById("cashier") ? document.getElementById("cashier").value.trim() : "",
      assistantCashier: document.getElementById("assistantCashier") ? document.getElementById("assistantCashier").value.trim() : ""
    };

    set(ref(db, "committee"), committeeData)
      .then(() => alert("কমিটির তথ্য সফলভাবে সংরক্ষণ হয়েছে"))
      .catch((err) => alert("ত্রুটি: " + err.message));
  });
}

onValue(ref(db, "committee"), (snapshot) => {
  const data = snapshot.val();
  if (!data) return;

  if (document.getElementById("president")) document.getElementById("president").value = data.president || "";
  if (document.getElementById("vicePresident")) document.getElementById("vicePresident").value = data.vicePresident || "";
  if (document.getElementById("secretary")) document.getElementById("secretary").value = data.secretary || "";
  if (document.getElementById("cashier")) document.getElementById("cashier").value = data.cashier || "";
  if (document.getElementById("assistantCashier")) document.getElementById("assistantCashier").value = data.assistantCashier || "";

  const setInnerText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.innerText = val || "নির্ধারিত নয়";
  };

  setInnerText("showPresident", data.president);
  setInnerText("showVicePresident", data.vicePresident);
  setInnerText("showSecretary", data.secretary);
  setInnerText("showCashier", data.cashier);
  setInnerText("showAssistantCashier", data.assistantCashier);
});

// ==========================================
// Part 10: Helper & Export Utility Functions
// ==========================================
document.getElementById("searchMemberInput")?.addEventListener("input", renderMembers);

window.downloadDatabaseBackup = function() {
  const backupData = {
    members: membersData,
    savings: savingsData,
    exportDate: new Date().toLocaleString('bn-BD')
  };

  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute("download", `Ekota_Samity_Backup_${new Date().toISOString().slice(0,10)}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
};

window.printReceipt = function(savingId) {
  const data = savingsData[savingId];
  if (!data) return;

  const memberName = membersData[data.memberId]?.name || "অজানা সদস্য";
  const receiptWindow = window.open('', '_blank');
  
  if (!receiptWindow) {
    alert("পপ-আপ ব্লক করা আছে! দয়া করে ব্রাউজারের Pop-up Allow করুন।");
    return;
  }

  receiptWindow.document.write(`
    <html>
      <head><title>জমা রসিদ</title></head>
      <body style="font-family: Arial; padding: 20px; text-align: center; border: 2px solid #000;">
        <h2>একতা ঐক্য সমবায় সমিতি</h2>
        <p>সঞ্চয় জমা রসিদ</p>
        <hr>
        <p style="text-align: left;"><b>সদস্যের নাম:</b> ${memberName}</p>
        <p style="text-align: left;"><b>মাস:</b> ${data.month}</p>
        <p style="text-align: left;"><b>জমার পরিমাণ:</b> ৳${data.amount}</p>
        <p style="text-align: left;"><b>তারিখ:</b> ${data.date || 'N/A'}</p>
        <br><br>
        <p style="text-align: right;">স্বাক্ষর: _________________</p>
      </body>
    </html>
  `);
  
  receiptWindow.document.close();
  receiptWindow.print();
};

window.sendFreeWhatsApp = function(phoneNumber, message) {
  if (!phoneNumber) {
    alert("সদস্যের মোবাইল নম্বর পাওয়া যায়নি!");
    return;
  }
  
  let cleanPhone = phoneNumber.replace(/[^0-9]/g, '');
  if (cleanPhone.startsWith('0')) {
    cleanPhone = '88' + cleanPhone;
  }

  const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank');
};

window.printMemberTotalReceipt = function(memberId) {
  const member = membersData ? membersData[memberId] : null;
  if (!member) {
    alert("সদস্যের তথ্য পাওয়া যায়নি!");
    return;
  }

  const memberSavings = Object.values(savingsData || {}).filter(s => s && s.memberId === memberId);

  if (memberSavings.length === 0) {
    alert("এই সদস্যের কোনো সঞ্চয়ের রেকর্ড পাওয়া যায়নি!");
    return;
  }

  let totalAmount = 0;
  let tableRows = "";

  memberSavings.forEach((s, index) => {
    const amount = Number(s.amount || 0);
    totalAmount += amount;
    tableRows += `
      <tr>
        <td style="border: 1px solid #ccc; padding: 6px; text-align: center;">${index + 1}</td>
        <td style="border: 1px solid #ccc; padding: 6px; text-align: center;">${s.month || 'N/A'}</td>
        <td style="border: 1px solid #ccc; padding: 6px; text-align: right;">৳${amount}/-</td>
      </tr>
    `;
  });

  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("আপনার ব্রাউজারের Pop-up Block করা আছে!");
    return;
  }

  const printContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>সকল মাসের সঞ্চয় বিবরণী - একতা সমিতি</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; color: #333; }
        .receipt-box { border: 2px solid #333; padding: 20px; border-radius: 8px; max-width: 480px; margin: 0 auto; }
        .header { text-align: center; border-bottom: 2px dashed #666; padding-bottom: 10px; margin-bottom: 15px; }
        .header h2 { margin: 0; font-size: 20px; color: #1a5276; }
        .header p { margin: 3px 0; font-size: 13px; font-weight: bold; }
        .member-info { margin-bottom: 15px; font-size: 14px; }
        .saving-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 14px; }
        .saving-table th { border: 1px solid #333; padding: 6px; background-color: #f2f2f2; }
        .total-row { font-weight: bold; background-color: #e8f8f5; }
        .footer { display: flex; justify-content: space-between; margin-top: 40px; padding-top: 10px; }
        .signature { text-align: center; border-top: 1px solid #000; width: 40%; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="receipt-box">
        <div class="header">
          <h2>একতা ঐক্য সমিতি</h2>
          <p>সকল মাসের সঞ্চয় বিবরণী (Statement)</p>
        </div>
        
        <div class="member-info">
          <p><b>সদস্যের নাম:</b> ${member.name || 'N/A'}</p>
          <p><b>মোবাইল নম্বর:</b> ${member.phone || 'N/A'}</p>
        </div>

        <table class="saving-table">
          <thead>
            <tr>
              <th>নং</th>
              <th>মাস</th>
              <th>পরিমাণ</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
            <tr class="total-row">
              <td colspan="2" style="border: 1px solid #333; padding: 6px; text-align: right;"><b>সর্বমোট জমা:</b></td>
              <td style="border: 1px solid #333; padding: 6px; text-align: right;"><b>৳${totalAmount}/-</b></td>
            </tr>
          </tbody>
        </table>

        <div class="footer">
          <div class="signature">সদস্যের স্বাক্ষর</div>
          <div class="signature">ক্যাশিয়ারের স্বাক্ষর</div>
        </div>
      </div>

      <script>
        window.onload = function() {
          window.print();
        };
      </script>
    </body>
    </html>
  `;

  printWindow.document.write(printContent);
  printWindow.document.close();
};
// ==========================================
// লগইন পেজ ও ট্যাব নেভিগেশন
// ==========================================
const adminTabBtn = document.getElementById("adminTabBtn");
const memberTabBtn = document.getElementById("memberTabBtn");
const adminLoginForm = document.getElementById("adminLoginForm");
const memberLoginForm = document.getElementById("memberLoginForm");

if (adminTabBtn && memberTabBtn) {
  // এডমিন ট্যাবে ক্লিক করলে
  adminTabBtn.addEventListener("click", () => {
    adminTabBtn.classList.add("active");
    memberTabBtn.classList.remove("active");
    adminLoginForm.classList.remove("hidden");
    memberLoginForm.classList.add("hidden");
  });

  // সদস্য ট্যাবে ক্লিক করলে
  memberTabBtn.addEventListener("click", () => {
    memberTabBtn.classList.add("active");
    adminTabBtn.classList.remove("active");
    memberLoginForm.classList.remove("hidden");
    adminLoginForm.classList.add("hidden");
  });
}
// ==========================================
// এডমিন লগইন প্রসেস
// ==========================================
const adminLoginForm = document.getElementById("adminLoginForm");

if (adminLoginForm) {
  adminLoginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const passInput = document.getElementById("adminPassword");
    const password = passInput ? passInput.value.trim() : "";

    // পাসওয়ার্ড পরীক্ষা (এখানে পছন্দমতো পাসওয়ার্ড বসাতে পারেন)
    if (password === "123456") {
      alert("লগইন সফল হয়েছে!");
      window.location.href = "dashboard.html"; // মূল ড্যাশবোর্ডে নিয়ে যাবে
    } else {
      alert("ভুল পাসওয়ার্ড! আবার চেষ্টা করুন।");
    }
  });
}