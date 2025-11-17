'use client'; // Client Component

import { useEffect, useState, useRef } from 'react';

// Component này nhận dữ liệu ban đầu (initial data) từ Server Component (page.js)
export default function HomeClient({ initialRate, formattedInitialRate, weatherResult }) {

  // Dùng 'useState' để quản lý tỷ giá
  // Tỷ giá ban đầu được nạp từ server
  const [currentRate, setCurrentRate] = useState(initialRate);
  const [rateText, setRateText] = useState(formattedInitialRate);
  
  // Dùng 'useRef' để lưu trữ mảng bong bóng, tránh re-render không cần thiết
  const createdBubbles = useRef([]);

  // Hàm fetch tỷ giá MỚI (chỉ dùng cho nút refresh trên client)
  const fetchNewExchangeRate = async () => {
    const rateEl = document.getElementById("rate");
    if (rateEl) rateEl.textContent = "Đang tải...";
    
    try {
      // Dùng fetch của trình duyệt, 'no-store' để lấy dữ liệu mới nhất
      const res = await fetch("https://open.er-api.com/v6/latest/USD", { cache: 'no-store' });
      const data = await res.json();
      
      if (data?.rates?.VND) {
        const newRate = data.rates.VND;
        const formattedRate = Math.trunc(newRate).toLocaleString('de-DE');
        
        setCurrentRate(newRate); // Cập nhật state
        setRateText(`1 USD = ${formattedRate} VND`); // Cập nhật state
      } else {
        setRateText("Không có dữ liệu tỷ giá");
      }
    } catch {
      setRateText("Lỗi khi tải tỷ giá");
    }
  };

  // useEffect này chỉ chạy 1 lần khi component được mount
  useEffect(() => {
    
    // CÁC BIẾN DOM
    const landing = document.getElementById("landing");
    const main = document.getElementById("mainContent");
    const viewBtn = document.getElementById("viewMoreBtn");
    const usdInput = document.getElementById("usdInput");
    const vndOutput = document.getElementById("vndOutput");
    const refreshBtn = document.getElementById("refreshBtn");
    const bubblesContainer = document.querySelector(".bubbles-background");
    const contactBtn = document.getElementById("contactBtn");
    const contactPopup = document.getElementById("contactPopup");
    const emailText = document.getElementById("emailText");
    const copyEmailBtn = document.getElementById("copyEmailBtn");
    
    const numBubbles = 20;

    // CÁC HÀM XỬ LÝ LOGIC

    // 1. Chuyển trang
    const handleViewClick = () => {
      if (landing && main) {
        landing.classList.add("fade-out");
        setTimeout(() => {
          landing.style.display = "none";
          landing.classList.remove("fade-out");
          main.classList.remove("hidden");
          main.setAttribute("aria-hidden", "false");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }, 600);
      }
    };

    // 2. Tỷ giá (Input)
    // Cần một hàm riêng vì 'currentRate' là state, không thể truy cập trực tiếp
    const handleUsdInput = (rate) => {
      const usd = parseFloat(usdInput.value);
      if (!isNaN(usd) && rate) {
          const vndValue = usd * rate;
          vndOutput.value = Math.trunc(vndValue).toLocaleString('de-DE');
      } else {
          vndOutput.value = "";
      }
    };
    
    // Hàm wrapper để dùng trong event listener
    const onUsdInputChange = () => handleUsdInput(currentRate);

    // 4. Bong bóng
    function createBubble() {
      if (!bubblesContainer) return;
      const bubble = document.createElement("div");
      bubble.classList.add("bubble");
      const size = Math.random() * 60 + 20;
      bubble.style.width = `${size}px`;
      bubble.style.height = `${size}px`;
      bubble.style.left = `${Math.random() * 100}%`;
      const animationDuration = Math.random() * 10 + 10;
      bubble.style.animationDuration = `${animationDuration}s`;
      bubble.style.animationDelay = `${Math.random() * 10}s`;
      bubblesContainer.appendChild(bubble);
      createdBubbles.current.push(bubble);

      const handleAnimationEnd = () => {
        bubble.remove();
        const index = createdBubbles.current.indexOf(bubble);
        if (index > -1) createdBubbles.current.splice(index, 1);
        createBubble();
        bubble.removeEventListener('animationend', handleAnimationEnd);
      };
      bubble.addEventListener('animationend', handleAnimationEnd);
    }

    // 5. Contact
    const handleContactClick = (e) => {
      e.stopPropagation();
      contactPopup?.classList.toggle("show");
    };

    const handleCopyClick = (e) => {
      e.stopPropagation();
      if (!emailText || !copyEmailBtn) return;
      const email = emailText.textContent;
      navigator.clipboard.writeText(email).then(() => {
        copyEmailBtn.classList.add("copied");
        setTimeout(() => {
          copyEmailBtn.classList.remove("copied");
        }, 2000);
      }).catch(err => {
        console.error("Không thể copy email: ", err);
      });
    };

    const handleClickOutside = (e) => {
      if (contactPopup?.classList.contains("show")) {
        if (!contactBtn?.contains(e.target) && !contactPopup?.contains(e.target)) {
          contactPopup.classList.remove("show");
        }
      }
    };

    // GẮN SỰ KIỆN
    viewBtn?.addEventListener("click", handleViewClick);
    refreshBtn?.addEventListener("click", fetchNewExchangeRate);
    usdInput?.addEventListener("input", onUsdInputChange);
    for (let i = 0; i < numBubbles; i++) {
      createBubble();
    }
    contactBtn?.addEventListener("click", handleContactClick);
    copyEmailBtn?.addEventListener("click", handleCopyClick);
    window.addEventListener("click", handleClickOutside);

    // HÀM DỌN DẸP (CLEANUP)
    return () => {
      viewBtn?.removeEventListener("click", handleViewClick);
      refreshBtn?.removeEventListener("click", fetchNewExchangeRate);
      usdInput?.removeEventListener("input", onUsdInputChange);
      contactBtn?.removeEventListener("click", handleContactClick);
      copyEmailBtn?.removeEventListener("click", handleCopyClick);
      window.removeEventListener("click", handleClickOutside);
      createdBubbles.current.forEach(bubble => bubble.remove());
    };

  }, []); // Mảng rỗng [] = Chạy 1 lần duy nhất khi component mount
  
  // Tách useEffect này ra để xử lý việc tính toán lại
  // mỗi khi 'currentRate' thay đổi (do bấm refresh)
  useEffect(() => {
    const usdInput = document.getElementById("usdInput");
    const vndOutput = document.getElementById("vndOutput");
    
    const usd = parseFloat(usdInput.value);
    if (!isNaN(usd) && currentRate) {
        const vndValue = usd * currentRate;
        vndOutput.value = Math.trunc(vndValue).toLocaleString('de-DE');
    } else if (usdInput.value === "") {
        vndOutput.value = "";
    }
  }, [currentRate]); // Chạy lại mỗi khi 'currentRate' thay đổi

  // JSX
  // Tỷ giá và Thời tiết giờ được render từ props và state
  return (
    <>
      <div className="bubbles-background"></div>

      <section id="landing">
        <div className="landing-content">
          <h1>Hola! Đây là trang web của Khang Nhi</h1>
          <p>Mình đến từ lớp chuyên ngành Vật lý Tin học, đây là bài tập về nhà của mình</p>
          <button id="viewMoreBtn">XEM THÊM</button>
        </div>
      </section>

      <main id="mainContent" className="hidden" aria-hidden="true">
        <section className="intro-section">
          <h1>Hola! Đây là trang web của Khang Nhi</h1>
          <p>Mình đến từ lớp chuyên ngành Vật lý Tin học, đây là bài tập về nhà của mình</p>
        </section>

        <section className="exchange-section">
          <h2>Tỷ giá USD/VND</h2>
          {/* Hiển thị tỷ giá từ state, được nạp ban đầu từ server */}
          <p id="rate">{rateText}</p> 
          <div className="converter">
            <div className="input-group">
              <label htmlFor="usdInput">USD:</label>
              <input id="usdInput" type="number" placeholder="Nhập USD" />
            </div>
            <div className="input-group">
              <label htmlFor="vndOutput">VND:</label>
              <input id="vndOutput" type="text" readOnly />
            </div>
          </div>
          <button id="refreshBtn">Làm mới</button>
        </section>

        <section className="weather-section">
          <h2>Dự báo thời tiết 7 ngày tại</h2>
          <h2>Thành phố Hồ Chí Minh</h2>
          <div id="weatherContainer" className="weather-container">
            {/* Render thời tiết từ props (đã được fetch từ server) */}
            {weatherResult.error && <p>{weatherResult.error}</p>}
            {weatherResult.data && weatherResult.data.map(day => (
              <div key={day.id} className="weather-card">
                <img src={day.iconUrl} alt={day.alt} style={{ filter: 'invert(15%) sepia(20%) saturate(2500%) hue-rotate(180deg) brightness(90%) contrast(90%)' }} />
                <h3>{day.date}</h3>
                <p>Thấp: {day.minTemp}</p>
                <p>Cao: {day.maxTemp}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Phần Contact */}
      <div className="contact-fab" id="contactBtn" title="Liên hệ">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
          <path d="M1.5 4.5h21a.5.5 0 0 1 .5.5v14a.5.5 0 0 1-.5.5h-21a.5.5 0 0 1-.5-.5v-14a.5.5 0 0 1 .5-.5Zm1.69 2.003L12 12.012l8.81-5.509-17.62 .001ZM3 7.412v11.088h18V7.412L12.247 13.9a.5.5 0 0 1-.494 0L3 7.412Z"/>
        </svg>
        <span>LIÊN HỆ</span>
      </div>

      <div className="contact-popup" id="contactPopup">
        <span id="emailText">21130224@student.hcmus.edu.vn</span>
        <button id="copyEmailBtn" title="Copy email">
          <svg className="copy-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
            <path d="M6.9998 6V3C6.9998 2.44772 7.44752 2 7.9998 2H19.9998C20.5521 2 20.9998 2.44772 20.9998 3V17C20.9998 17.5523 20.5521 18 19.9998 18H16.9998V20.9991C16.9998 21.5519 16.552 22 15.9991 22H4.00066C3.4479 22 3.00066 21.5523 3.00066 20.9991V8C3.00066 7.44772 3.44837 7 4.00066 7H6.9998V6ZM8.9998 6H16.9998V16H18.9998V4H8.9998V6ZM5.00066 9V20H14.9998V9H5.00066Z"/>
          </svg>
          <span className="copied-text">Đã sao chép!</span>
        </button>
      </div>
    </>
  );
}