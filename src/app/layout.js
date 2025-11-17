import "./globals.css";

export const metadata = {
  title: "Hola! Đây là trang web của Khang Nhi",
  description: "Bài tập về nhà của mình.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}