import HomeClient from './HomeClient'; // Import component

// Chức năng chạy trên Server

async function getExchangeRate() {
  try {
    // Chúng ta cache lại trong 1 giờ (3600s) để không gọi API liên tục
    const res = await fetch("https://open.er-api.com/v6/latest/USD", { 
      next: { revalidate: 3600 } 
    });
    const data = await res.json();
    
    if (data?.rates?.VND) {
      const rate = data.rates.VND;
      const formattedRate = Math.trunc(rate).toLocaleString('de-DE');
      return { 
        rate: rate, 
        formattedRate: `1 USD = ${formattedRate} VND` 
      };
    }
  } catch (error) {
    console.error("Lỗi khi fetch tỷ giá:", error);
  }
  // Trả về giá trị mặc định nếu lỗi
  return { rate: 0, formattedRate: "Không thể tải tỷ giá" };
}

async function getWeather() {
  // Map icon
  const weatherIcons = {
    0: "wi-day-sunny", 1: "wi-day-cloudy", 2: "wi-cloudy", 3: "wi-cloudy-gusts",
    45: "wi-fog", 48: "wi-fog", 51: "wi-sprinkle", 53: "wi-sprinkle", 55: "wi-sprinkle",
    61: "wi-rain", 63: "wi-rain", 65: "wi-rain-wind", 66: "wi-sleet", 67: "wi-sleet",
    71: "wi-snow", 73: "wi-snow", 75: "wi-snow", 77: "wi-snow",
    80: "wi-showers", 81: "wi-showers", 82: "wi-showers", 85: "wi-snow", 86: "wi-snow",
    95: "wi-thunderstorm", 96: "wi-thunderstorm", 99: "wi-thunderstorm"
  };

  try {
    const url = "https://api.open-meteo.com/v1/forecast?latitude=10.762622&longitude=106.660172&daily=temperature_2m_max,temperature_2m_min,weathercode&timezone=auto";
    const res = await fetch(url, { 
      next: { revalidate: 3600 } // Cache 1 giờ
    });
    const data = await res.json();

    if (!data?.daily) {
      return { error: "Không có dữ liệu thời tiết" };
    }

    // Xử lý dữ liệu ngay trên server
    const { time, temperature_2m_max, temperature_2m_min, weathercode } = data.daily;
    const days = Math.min(7, time.length);
    const weatherData = [];

    for (let i = 0; i < days; i++) {
      const code = weathercode[i];
      const iconName = weatherIcons[code] || "wi-na"; 
      const iconUrl = `https://cdn.jsdelivr.net/gh/erikflowers/weather-icons/svg/${iconName}.svg`;
      const [year, month, day] = time[i].split("-");
      
      weatherData.push({
        id: time[i], // Dùng làm key
        iconUrl: iconUrl,
        alt: `Thời tiết ${code}`,
        date: `${day}/${month}/${year}`,
        minTemp: `${Number(temperature_2m_min[i]).toFixed(1)}°C`,
        maxTemp: `${Number(temperature_2m_max[i]).toFixed(1)}°C`,
      });
    }
    return { data: weatherData };

  } catch (error) {
    console.error("Lỗi khi fetch thời tiết:", error);
    return { error: "Lỗi khi tải dữ liệu thời tiết" };
  }
}

// Component Trang Chính (Server Component)

export default async function Home() {
  
  // Gọi cả 2 hàm fetch song song để có tốc độ nhanh nhất
  const [exchangeData, weatherResult] = await Promise.all([
    getExchangeRate(),
    getWeather()
  ]);

  // Server đã có dữ liệu! Giờ render HomeClient và truyền data vào
  return (
    <HomeClient 
      initialRate={exchangeData.rate} 
      formattedInitialRate={exchangeData.formattedRate}
      weatherResult={weatherResult}
    />
  );
}