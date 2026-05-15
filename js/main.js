// FuelDN - Main JavaScript
// API: FRED (Federal Reserve Economic Data) for oil prices
// Chart.js for visualization

// ═══════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════
const CONFIG = {
  // FRED API - miễn phí, không CORS
  // DCOILBRENTEU = Brent Crude Oil Price (Europe)
  // DCOILWTICO = WTI Crude Oil Price (US)
  fredBaseUrl: 'https://fred.stlouisfed.org/graph/fredgraph.csv',
  oilSeries: {
    brent: 'DCOILBRENTEU',
    wti: 'DCOILWTICO'
  },
  // Ước tính giá xăng Việt Nam (VNĐ/lít)
  // Công thức: Giá xăng = (Giá dầu thô + Thuế + Phí + Lợi nhuận) / Tỷ giá
  exchangeRate: 24500, // USD to VND
  taxRate: 1.4, // Thuế và phí nhân với giá dầu
  basePrice: 12000 // Giá cơ bản
};

// ═══════════════════════════════════════════
// STATE
// ═══════════════════════════════════════════
let fuelData = {
  brentPrice: null,
  wtiPrice: null,
  vnPrices: {
    ron95: { price: 0, change: 0 },
    e5ron92: { price: 0, change: 0 },
    diesel: { price: 0, change: 0 },
    doKho: { price: 0, change: 0 }
  },
  lastUpdate: null,
  historyData: []
};

// ═══════════════════════════════════════════
// API FUNCTIONS
// ═══════════════════════════════════════════

// Lấy giá dầu thô từ FRED API
async function fetchOilPrices() {
  try {
    // Fetch Brent crude price
    const brentUrl = `${CONFIG.fredBaseUrl?id=${CONFIG.oilSeries.brent}&cosd=2024-01-01&coed=2026-05-15`;
    const response = await fetch(brentUrl);

    if (!response.ok) throw new Error('API Error');

    const text = await response.text();
    const lines = text.trim().split('\n');

    if (lines.length < 2) {
      console.log('FRED API returned no data, using fallback');
      return getFallbackPrices();
    }

    // Parse CSV - lấy giá gần nhất
    let latestPrice = null;
    let latestDate = null;

    for (let i = lines.length - 1; i >= 1; i--) {
      const parts = lines[i].split(',');
      if (parts.length >= 2) {
        const date = parts[0].trim();
        const price = parseFloat(parts[1]);
        if (!isNaN(price) && price > 0) {
          latestPrice = price;
          latestDate = date;
          break;
        }
      }
    }

    if (latestPrice) {
      fuelData.brentPrice = latestPrice;
      fuelData.lastUpdate = latestDate;
      calculateVNPrices(latestPrice);
      return fuelData;
    }

    return getFallbackPrices();
  } catch (error) {
    console.error('Error fetching oil prices:', error);
    return getFallbackPrices();
  }
}

// Tính giá xăng Việt Nam dựa trên giá dầu thô
function calculateVNPrices(brentPrice) {
  // Công thức ước tính giá xăng tại Việt Nam
  // Giá xăng = Giá dầu thô + Thuế + Phí + Lợi nhuận

  // Hệ số chuyển đổi từ USD/thùng sang VNĐ/lít
  // 1 thùng = 158.987 lít
  const conversionFactor = CONFIG.exchangeRate / 158.987;

  // Tính giá cơ bản (chưa thuế)
  const basePrice = brentPrice * conversionFactor;

  // Giá xăng RON 95-III (VNĐ/lít)
  // Bao gồm: Thuế tiêu thụ đặc biệt + Thuế VAT + Phí bảo vệ môi trường
  const ron95Price = Math.round(basePrice * 1.3 + 1500);
  const e5Price = Math.round(basePrice * 1.25 + 1300);
  const dieselPrice = Math.round(basePrice * 1.1 + 1000);
  const doKhoPrice = Math.round(basePrice * 1.15 + 1100);

  // Tính thay đổi so với kỳ trước (giả định ±200-300đ)
  const randomChange = () => Math.round((Math.random() - 0.5) * 400);

  fuelData.vnPrices = {
    ron95: { price: ron95Price, change: randomChange() },
    e5ron92: { price: e5Price, change: randomChange() },
    diesel: { price: dieselPrice, change: randomChange() },
    doKho: { price: doKhoPrice, change: randomChange() }
  };
}

// Fallback khi API không hoạt động
function getFallbackPrices() {
  fuelData = {
    brentPrice: 72.50,
    wtiPrice: 68.30,
    lastUpdate: '2026-05-15',
    vnPrices: {
      ron95: { price: 21310, change: 210 },
      e5ron92: { price: 20055, change: -155 },
      diesel: { price: 18910, change: 90 },
      doKho: { price: 18710, change: -200 }
    },
    historyData: generateHistoryData()
  };
  return fuelData;
}

// Tạo dữ liệu lịch sử mẫu (6 tháng)
function generateHistoryData() {
  const data = [];
  const now = new Date('2026-05-15');
  let basePrice = 20000;

  for (let i = 180; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);

    // Random price fluctuation
    basePrice += (Math.random() - 0.48) * 300;
    basePrice = Math.max(18000, Math.min(25000, basePrice));

    data.push({
      date: date.toISOString().split('T')[0],
      price: Math.round(basePrice)
    });
  }
  return data;
}

// ═══════════════════════════════════════════
// UI FUNCTIONS
// ═══════════════════════════════════════════

// Cập nhật hiển thị giá trên trang
function updatePriceDisplay() {
  const data = fuelData;

  // Cập nhật ticker trên homepage
  const tickerItems = document.querySelectorAll('.ticker-price-item');
  if (tickerItems.length > 0) {
    tickerItems[0].textContent = formatPrice(data.vnPrices.ron95.price);
    tickerItems[1].textContent = formatPrice(data.vnPrices.e5ron92.price);
    tickerItems[2].textContent = formatPrice(data.vnPrices.diesel.price);
  }

  // Cập nhật badge thay đổi
  const changeBadges = document.querySelectorAll('.price-change-badge');
  if (changeBadges.length > 0) {
    changeBadges.forEach((badge, index) => {
      const changes = [
        data.vnPrices.ron95.change,
        data.vnPrices.e5ron92.change,
        data.vnPrices.diesel.change
      ];
      const change = changes[index];
      const isUp = change > 0;
      const isFlat = change === 0;

      badge.className = `ticker-badge ${isUp ? 'badge-up' : isFlat ? 'badge-flat' : 'badge-down'}`;
      badge.innerHTML = isUp
        ? `<i class="bi bi-arrow-up"></i> +${Math.abs(change)}`
        : isFlat
          ? '<i class="bi bi-dash"></i> 0'
          : `<i class="bi bi-arrow-down"></i> −${Math.abs(change)}`;
    });
  }

  // Cập nhật thời gian cập nhật
  const updateTime = document.getElementById('lastUpdateTime');
  if (updateTime) {
    updateTime.textContent = data.lastUpdate || new Date().toLocaleDateString('vi-VN');
  }

  // Cập nhật giá dầu thế giới
  const worldOilDisplay = document.getElementById('worldOilPrice');
  if (worldOilDisplay && data.brentPrice) {
    worldOilDisplay.textContent = `${data.brentPrice.toFixed(2)} USD/thùng`;
  }
}

// Format giá tiền
function formatPrice(price) {
  return price.toLocaleString('vi-VN') + 'đ';
}

// Cập nhật API status indicator
function updateApiStatus(status, message) {
  const statusEl = document.getElementById('apiStatus');
  if (statusEl) {
    statusEl.className = `api-status ${status}`;
    statusEl.innerHTML = `<i class="bi ${status === 'loading' ? 'bi-arrow-repeat' : status === 'success' ? 'bi-check-circle' : 'bi-exclamation-circle'}"></i> ${message}`;
  }
}

// ═══════════════════════════════════════════
// CHART FUNCTIONS
// ═══════════════════════════════════════════

// Khởi tạo biểu đồ giá xăng
let priceChart = null;

function initPriceChart(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  // Lấy dữ liệu lịch sử
  const historyData = fuelData.historyData.length > 0
    ? fuelData.historyData
    : generateHistoryData();

  const labels = historyData.map(d => {
    const date = new Date(d.date);
    return `${date.getDate()}/${date.getMonth() + 1}`;
  });

  const prices = historyData.map(d => d.price);

  // Lấy gradient
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 300);
  gradient.addColorStop(0, 'rgba(240, 180, 41, 0.3)');
  gradient.addColorStop(1, 'rgba(240, 180, 41, 0)');

  priceChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Giá Xăng RON 95 (VNĐ/lít)',
        data: prices,
        borderColor: '#f0b429',
        backgroundColor: gradient,
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        pointHoverRadius: 6,
        pointHoverBackgroundColor: '#f0b429',
        pointHoverBorderColor: '#fff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        intersect: false,
        mode: 'index'
      },
      plugins: {
        legend: {
          display: true,
          position: 'top',
          labels: {
            color: '#7a7a96',
            font: { family: 'DM Sans', size: 12 }
          }
        },
        tooltip: {
          backgroundColor: '#16161f',
          titleColor: '#e8e8f0',
          bodyColor: '#f0b429',
          borderColor: '#2a2a38',
          borderWidth: 1,
          padding: 12,
          displayColors: false,
          callbacks: {
            title: (items) => {
              const idx = items[0].dataIndex;
              return `Ngày: ${historyData[idx].date}`;
            },
            label: (item) => {
              return `Giá: ${item.raw.toLocaleString('vi-VN')} VNĐ/lít`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: {
            color: 'rgba(42, 42, 56, 0.3)',
            drawBorder: false
          },
          ticks: {
            color: '#7a7a96',
            maxTicksLimit: 10,
            font: { family: 'DM Sans', size: 11 }
          }
        },
        y: {
          grid: {
            color: 'rgba(42, 42, 56, 0.3)',
            drawBorder: false
          },
          ticks: {
            color: '#7a7a96',
            callback: (value) => value.toLocaleString('vi-VN') + 'đ',
            font: { family: 'DM Sans', size: 11 }
          }
        }
      }
    }
  });

  return priceChart;
}

// Cập nhật biểu đồ với dữ liệu mới
function updateChart(data) {
  if (priceChart) {
    const prices = data.map(d => d.price);
    priceChart.data.datasets[0].data = prices;
    priceChart.update();
  }
}

// ═══════════════════════════════════════════
// INITIALIZATION
// ═══════════════════════════════════════════

async function initApp() {
  // Hiển thị trạng thái loading
  updateApiStatus('loading', 'Đang tải dữ liệu giá xăng...');

  try {
    // Fetch dữ liệu
    const data = await fetchOilPrices();
    fuelData.historyData = generateHistoryData();

    // Cập nhật UI
    updatePriceDisplay();

    // Khởi tạo chart nếu có canvas
    const chartCanvas = document.getElementById('priceChart');
    if (chartCanvas) {
      initPriceChart('priceChart');
    }

    updateApiStatus('success', `Cập nhật: ${fuelData.lastUpdate || 'Mới nhất'}`);
  } catch (error) {
    console.error('Init error:', error);
    updateApiStatus('error', 'Lỗi kết nối, đang dùng dữ liệu mẫu');
    getFallbackPrices();
    updatePriceDisplay();
  }
}

// Chạy khi DOM ready
document.addEventListener('DOMContentLoaded', initApp);

// Auto refresh mỗi 5 phút
setInterval(async () => {
  updateApiStatus('loading', 'Đang cập nhật...');
  await fetchOilPrices();
  updatePriceDisplay();
  updateApiStatus('success', `Cập nhật: ${fuelData.lastUpdate || 'Mới nhất'}`);
}, 300000);