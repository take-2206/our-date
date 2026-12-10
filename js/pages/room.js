// LoveSync room module: màn hình chính = căn phòng có hai nhân vật + thú cưng (kiểu game nuôi pet).
// Lịch, buổi hẹn, ghi chú, trò chơi, album, cài đặt mở bằng thanh menu dưới (nav() trong core.js).
// Ảnh nền (1 hình cho mọi màn hình). Tỉ lệ 941x1672 được dùng trong theme-cozy.css.
const ROOM_BG = './img/bg/village-snow.webp';
const ROOM_BG_WIDE = './img/bg/village-snow-wide.png'; // máy tính

// Đã bỏ tắt đèn: luôn sáng (render.js và actions.js vẫn gọi hàm này nên giữ lại)
function roomLightsOn() {
  return true;
}

function roomArt() {
  return `<picture><source media="(orientation: landscape) and (min-width: 900px)" srcset="${ROOM_BG_WIDE}"><img class="room-bg" src="${ROOM_BG}" alt="" draggable="false"></picture>`;
}

// Tuyết rơi: delay âm theo đồng hồ nên render() lại không làm tuyết rơi lại từ đầu
function roomSnowHtml() {
  const now = performance.now() / 1000;
  const flakes = Array.from({ length: 40 }, (_, i) => {
    const size = 3 + (i % 3) * 2;
    const duration = 7 + ((i * 7) % 8);
    const delay = (now + i * 1.7) % duration;
    return `<i style="left:${(i * 37) % 100}%;width:${size}px;height:${size}px;animation-duration:${duration}s;animation-delay:-${delay.toFixed(2)}s"></i>`;
  }).join('');
  return `<div class="room-snow" aria-hidden="true">${flakes}</div>`;
}

function vRoom() {
  const jarLabel = t(petCardView == 'jar' ? 'petViewToggle' : 'feelingsJar');
  const jarToggle = `<button class="ib room-feelings-toggle" type="button" data-a="petViewToggle" aria-label="${jarLabel}" title="${jarLabel}" aria-pressed="${petCardView == 'jar'}">${I.jar}</button>`;
  return `<div class="room">${roomArt()}${roomSnowHtml()}${head('', t('shared'), dayHeadBadge(), jarToggle)}${petCardHtml()}</div>`;
}