// === INISIALISASI DATA ===
let transactions = [];
let currentType = "keluar";
let myChart = null;

// Auth State
let token = localStorage.getItem("moneylife_token");
let isLoginMode = true;

// API URL (Relatif agar berjalan otomatis di Vercel mapun Lokal)
const API_URL = "/api";

// Pemetaan Kategori ke Ikon FontAwesome Modern
const categoryIcons = {
  Makanan: "fa-burger",
  Kampus: "fa-graduation-cap",
  Transportasi: "fa-car-side",
  Gaji: "fa-money-bill-wave",
  Tagihan: "fa-file-invoice",
  Hiburan: "fa-gamepad",
  Lainnya: "fa-box-open",
};

// Fungsi Format Rupiah
const formatRupiah = (angka) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(angka);
};

// === NAVIGASI LIQUID ===
function navigate(pageId) {
  document
    .querySelectorAll(".page")
    .forEach((page) => page.classList.remove("active"));
  document
    .querySelectorAll(".nav-item")
    .forEach((nav) => nav.classList.remove("active"));

  if (pageId === "login") {
    document.getElementById("page-login").classList.add("active");
    document.getElementById("bottomNav").style.display = "none";
    document.getElementById("btnLogout").style.display = "none";
    return;
  }

  document.getElementById(`page-${pageId}`).classList.add("active");
  document.getElementById("bottomNav").style.display = "flex";
  document.getElementById("btnLogout").style.display = "inline-block";

  if (pageId !== "add" && pageId !== "login" && event && event.currentTarget) {
    if(event.currentTarget.classList) event.currentTarget.classList.add("active");
  }
  
  if (pageId === "home") {
      fetchTransactions();
  }
}

// === AUTHENTICATION API ===
document.getElementById("toggleAuth").addEventListener("click", () => {
    isLoginMode = !isLoginMode;
    document.getElementById("loginTitle").innerText = isLoginMode ? "Masuk ke MoneyLife" : "Daftar Akun Baru";
    document.getElementById("btnAuth").innerText = isLoginMode ? "Masuk" : "Daftar";
    document.getElementById("toggleAuth").innerText = isLoginMode ? "Daftar di sini" : "Masuk ke akun";
});

document.getElementById("authForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const username = document.getElementById("authUsername").value;
    const password = document.getElementById("authPassword").value;
    
    const endpoint = isLoginMode ? "/login" : "/register";
    
    try {
        const res = await fetch(API_URL + endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });
        const data = await res.json();
        
        if (res.ok) {
            if (isLoginMode) {
                token = data.token;
                localStorage.setItem("moneylife_token", token);
                navigate("home");
            } else {
                alert("Pendaftaran berhasil! Silakan masuk.");
                isLoginMode = true;
                document.getElementById("toggleAuth").click();
            }
        } else {
            alert(data.error || "Gagal autentikasi.");
        }
    } catch (err) {
        alert("Tidak dapat terhubung ke server.");
    }
});

document.getElementById("btnLogout").addEventListener("click", () => {
    token = null;
    localStorage.removeItem("moneylife_token");
    transactions = [];
    navigate("login");
});

// === FETCH DATA API ===
async function fetchTransactions() {
    if (!token) return navigate("login");
    
    try {
        const res = await fetch(API_URL + "/transactions", {
            headers: { "Authorization": `Bearer ${token}` }
        });
        if (res.ok) {
            transactions = await res.json();
            renderDashboard();
        } else {
            // Token mungkin invalid
            if(res.status === 401 || res.status === 403) {
                navigate('login');
            }
        }
    } catch(e) {
        console.error("Gagal mengambil data", e);
    }
}

// === INPUT OTOMATIS RUPIAH ===
const inputAmount = document.getElementById("inputAmount");
inputAmount.addEventListener("keyup", function () {
  let val = this.value.replace(/[^,\d]/g, "");
  if (val === "") {
    this.value = "";
    return;
  }
  this.value = formatRupiah(val).replace("Rp", "Rp ");
});

// === FITUR TEMA & PRIVASI ===
document.getElementById("btnTheme").addEventListener("click", () => {
  document.body.classList.toggle("dark-mode");
  const isDark = document.body.classList.contains("dark-mode");
  document.querySelector("#btnTheme i").className = isDark
    ? "fa-solid fa-sun"
    : "fa-solid fa-moon";
  if (myChart) renderChart(lastIncome, lastExpense);
});

document.getElementById("btnPrivacy").addEventListener("click", () => {
  document.body.classList.toggle("privacy-on");
  const isPrivacy = document.body.classList.contains("privacy-on");
  document.querySelector("#btnPrivacy i").className = isPrivacy
    ? "fa-solid fa-eye"
    : "fa-solid fa-eye-slash";
});

// Tombol Transaksi
document.querySelectorAll(".type-btn").forEach((btn) => {
  btn.addEventListener("click", function () {
    document
      .querySelectorAll(".type-btn")
      .forEach((b) => b.classList.remove("active"));
    this.classList.add("active");
    currentType = this.getAttribute("data-type");
  });
});

// === SIMPAN TRANSAKSI ===
document.getElementById("trxForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  let rawAmount = inputAmount.value.replace(/[^,\d]/g, "");
  let category = document.getElementById("inputCategory").value;

  if (category === "Lainnya") {
    const newCat = prompt("Nama kategori baru:");
    if (newCat) {
      category = newCat;
      categoryIcons[category] = "fa-star"; // Icon default untuk custom
    }
  }

  const newTrx = {
    amount: parseInt(rawAmount),
    type: currentType,
    category: category,
    desc: document.getElementById("inputDesc").value,
    date: new Date().toISOString(),
  };

  try {
      const res = await fetch(API_URL + "/transactions", {
          method: "POST",
          headers: { 
              "Content-Type": "application/json",
              "Authorization": `Bearer ${token}` 
          },
          body: JSON.stringify(newTrx)
      });
      
      if(res.ok) {
          document.getElementById("trxForm").reset();
          inputAmount.value = "";
          navigate("home");
      } else {
          alert("Gagal menyimpan transaksi");
      }
  } catch(e) {
      alert("Error server.");
  }
});

// === EVENT LISTENER FILTER WAKTU ===
document
  .getElementById("timeFilter")
  .addEventListener("change", renderDashboard);

// === RENDER DASHBOARD & FILTER WAKTU ===
let lastIncome = 0;
let lastExpense = 0;

function renderDashboard() {
  const filterType = document.getElementById("timeFilter").value;
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  // Filter Data berdasarkan pilihan dropdown
  let filteredTrx = transactions.filter((trx) => {
    const trxDate = new Date(trx.date);
    if (filterType === "bulan_ini") {
      return (
        trxDate.getMonth() === currentMonth &&
        trxDate.getFullYear() === currentYear
      );
    } else if (filterType === "bulan_lalu") {
      let lastMonth = currentMonth - 1;
      let year = currentYear;
      if (lastMonth < 0) {
        lastMonth = 11;
        year -= 1;
      }
      return trxDate.getMonth() === lastMonth && trxDate.getFullYear() === year;
    } else if (filterType === "lewat") {
      let lastMonth = currentMonth - 1;
      let year = currentYear;
      if (lastMonth < 0) {
        lastMonth = 11;
        year -= 1;
      }
      const limitDate = new Date(year, lastMonth, 1);
      return trxDate < limitDate;
    }
    return true; // "semua"
  });

  let total = 0,
    chartIncome = 0,
    chartExpense = 0;
  const recentList = document.getElementById("recentList");
  recentList.innerHTML = "";

  const sortedTrx = [...filteredTrx].sort((a, b) => b.id - a.id);

  sortedTrx.forEach((trx, index) => {
    const amount = parseFloat(trx.amount);
    if (trx.type === "masuk") {
      total += amount;
      chartIncome += amount;
    } else {
      total -= amount;
      chartExpense += amount;
    }

    if (index < 5) {
      const li = document.createElement("li");
      const isMasuk = trx.type === "masuk";
      const iconClass = categoryIcons[trx.category] || "fa-box";

      li.innerHTML = `
                <div class="trx-info">
                    <div class="trx-icon"><i class="fa-solid ${iconClass}"></i></div>
                    <div>
                        <strong>${trx.category}</strong> <br>
                        <small style="color:var(--text-muted)">${trx.description || trx.desc}</small>
                    </div>
                </div>
                <div class="money-text ${isMasuk ? "text-success" : "text-danger"}">
                    ${isMasuk ? "+" : "-"} ${formatRupiah(parseFloat(trx.amount))}
                </div>
            `;
      recentList.appendChild(li);
    }
  });

  document.getElementById("mainBalance").innerText = formatRupiah(total);

  // Pengeluaran Teratas (berdasarkan filter)
  const topExpensesList = document.getElementById("topExpensesList");
  const expenses = filteredTrx
    .filter((t) => t.type === "keluar")
    .sort((a, b) => b.amount - a.amount);
  topExpensesList.innerHTML = "";
  if (expenses.length === 0)
    topExpensesList.innerHTML =
      "<li><small>Belum ada data pengeluaran</small></li>";

  expenses.slice(0, 3).forEach((trx) => {
    const iconClass = categoryIcons[trx.category] || "fa-box";
    const li = document.createElement("li");
    li.innerHTML = `
            <div class="trx-info">
                <div class="trx-icon"><i class="fa-solid ${iconClass}"></i></div>
                <span>${trx.category}</span>
            </div>
            <span class="money-text text-danger">${formatRupiah(parseFloat(trx.amount))}</span>
        `;
    topExpensesList.appendChild(li);
  });

  lastIncome = chartIncome;
  lastExpense = chartExpense;
  renderChart(chartIncome, chartExpense);
}

// === DIAGRAM BATANG (BAR CHART) ===
function renderChart(income = 0, expense = 0) {
  const ctx = document.getElementById("financeChart").getContext("2d");
  if (myChart) myChart.destroy();

  const isDark = document.body.classList.contains("dark-mode");
  const textColor = isDark ? "#f5f6fa" : "#2d3436";
  const gridColor = isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.05)";

  myChart = new Chart(ctx, {
    type: "bar", 
    data: {
      labels: ["Pemasukan", "Pengeluaran"],
      datasets: [
        {
          label: "Total (Rp)",
          data: [income, expense],
          backgroundColor: ["#00b894", "#ff7675"],
          borderRadius: 8,
          barThickness: 50,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } }, 
      scales: {
        y: {
          beginAtZero: true,
          grid: { color: gridColor },
          ticks: { color: textColor },
        },
        x: { grid: { display: false }, ticks: { color: textColor } },
      },
    },
  });
}

// Inisialisasi awal
window.onload = () => {
    if (token) navigate("home");
    else navigate("login");
};
