// Nội dung gốc của trang chủ. Admin sửa ngay trên trang thì bản đã sửa (lưu ở database) được dùng thay.
import { homeImageUrl } from '../../api/homeApi';
import cup from '../../assets/anh/nang-cup.jpg';
import briefing from '../../assets/anh/hlv-dan-do.jpg';
import listening from '../../assets/anh/lang-nghe.jpg';
import champions from '../../assets/anh/champions-cup.jpg';
import huddle from '../../assets/anh/hop-doi.jpg';
import warmUp from '../../assets/anh/khoi-dong.jpg';
import stretching from '../../assets/anh/gian-co.jpg';
import lineUp from '../../assets/anh/dong-doi.jpg';
import groupDrill from '../../assets/anh/tap-nhom.jpg';
import evening from '../../assets/anh/lop-toi.jpg';
import dribbling from '../../assets/anh/dan-bong.jpg';
import queue from '../../assets/anh/xep-hang.jpg';
import gamuda from '../../assets/anh/san-gamuda.jpg';
import award from '../../assets/anh/giai-dau.jpg';
import littleCup from '../../assets/anh/cup-nhi.jpg';
import firstTouch from '../../assets/anh/cham-bong.jpg';
import sunset from '../../assets/anh/hoang-hon.jpg';
import poster from '../../assets/anh/poster-tuyen-sinh.jpg';

/** Ảnh có sẵn. Tên có thể đã lưu trong database nên KHÔNG đổi tên các khóa này. */
const ASSETS = {
  'nang-cup': cup,
  'hlv-dan-do': briefing,
  'lang-nghe': listening,
  'champions-cup': champions,
  'hop-doi': huddle,
  'khoi-dong': warmUp,
  'gian-co': stretching,
  'dong-doi': lineUp,
  'tap-nhom': groupDrill,
  'lop-toi': evening,
  'dan-bong': dribbling,
  'xep-hang': queue,
  'san-gamuda': gamuda,
  'giai-dau': award,
  'cup-nhi': littleCup,
  'cham-bong': firstTouch,
  'hoang-hon': sunset,
  'poster-tuyen-sinh': poster,
};

/** "asset:ten-anh" = ảnh có sẵn; còn lại là id ảnh Admin tải lên */
export const imageUrl = (ref) => (ref.startsWith('asset:') ? ASSETS[ref.slice(6)] : homeImageUrl(ref));
export const toSlides = (pictures) => pictures.map((p) => ({ src: imageUrl(p.image), caption: p.caption || '' }));

export const DEFAULT_SLOGAN = 'Giữ lửa đam mê, lớn cùng trái bóng';
/** Ảnh bìa khi Admin chưa tải ảnh bìa riêng */
export const DEFAULT_COVERS = [firstTouch, warmUp, lineUp];
/** Ảnh máy căn chưa chuẩn nên đặt sẵn vị trí dọc để thấy đủ người */
export const COVER_FOCUS = { [sunset]: 100, [firstTouch]: 64 };
/** Ba ảnh cao dần trong phần Về FYFA: [ảnh, chữ trên ảnh, phần ảnh cần giữ khi cắt] */
export const ABOUT_STEPS = [[huddle, 'aboutStepA', '12% 50%'], [warmUp, 'aboutStepB', '62% 60%'], [littleCup, 'aboutStepC', '50% 30%']];
/** Ảnh hoạt động dùng cho sân chưa có ảnh riêng */
export const TRAINING = [warmUp, dribbling, evening, groupDrill, sunset, firstTouch];
/** Ảnh hoạt động chung cho khung chi tiết sân (sân chưa có đủ ảnh riêng); mỗi sân tối đa 10 ảnh */
export const PITCH_SAMPLES = [warmUp, dribbling, evening, groupDrill, sunset, firstTouch, stretching, lineUp, queue, huddle, briefing, listening];
export const PITCH_PHOTO_MAX = 10;
export const GAMUDA_IMAGES = [{ src: gamuda, caption: 'Buổi tập tại sân Gamuda Khuyến Lương' }];

/** Các dòng chữ sửa được: { nhãn trong form sửa, nội dung gốc } */
export const TEXTS = {
  navAbout: { label: 'Mục 1 (tới phần giới thiệu)', value: 'Về FYFA', max: 20 },
  navSchedule: { label: 'Mục 2 (tới sân tập)', value: 'Sân tập', max: 20 },
  navUpcoming: { label: 'Mục 3 (tới thông báo, chỉ hiện khi có thông báo)', value: 'Thông báo', max: 20 },
  navClasses: { label: 'Mục 4 (tới lớp học)', value: 'Lớp học', max: 20 },
  navFees: { label: 'Mục 5 (tới học phí)', value: 'Học phí', max: 20 },
  navShop: { label: 'Mục cửa hàng (chỉ hiện khi đang mở bán)', value: 'Cửa hàng', max: 20 },
  navStories: { label: 'Mục 6 (tới hoạt động)', value: 'Hoạt động', max: 20 },
  navReview: { label: 'Mục 7 (tới đánh giá HLV)', value: 'Đánh giá HLV', max: 20 },
  navContact: { label: 'Mục 8 (tới liên hệ)', value: 'Liên hệ', max: 20 },
  heroBadge: { label: 'Nhãn nhỏ phía trên khẩu hiệu', value: 'Học viện bóng đá trẻ em Hà Nội', max: 50 },
  heroText: { label: 'Dòng giới thiệu', value: 'Trung tâm bóng đá cộng đồng cho các cầu thủ nhí Hà Nội, tập trên sân cỏ mỗi cuối tuần.', max: 240, long: true },
  heroButton: { label: 'Chữ trên nút chính (tới phần liên hệ)', value: 'Đăng ký tập thử', max: 30 },
  heroButtonSchedule: { label: 'Chữ trên nút phụ (tới lịch tập)', value: 'Tìm sân gần nhà', max: 30 },
  factAges: { label: 'Ô 1: độ tuổi', value: '5 – 15 tuổi', max: 24 },
  factAgesNote: { label: 'Ô 1: dòng nhỏ', value: 'Chia nhóm theo lứa tuổi', max: 40 },
  factDays: { label: 'Ô 2: ngày tập khi chưa tải được lịch', value: 'T7 & Chủ nhật', max: 24 },
  factDaysNote: { label: 'Ô 2 (ngày tập): dòng nhỏ', value: 'Lịch tập hằng tuần', max: 40 },
  factPitches: { label: 'Ô 3: số sân khi chưa tải được lịch', value: '6 sân tập', max: 24 },
  factPitchesNote: { label: 'Ô 3 (số sân): dòng nhỏ', value: 'Tại Hà Nội', max: 40 },
  factTrial: { label: 'Ô 4: ưu đãi', value: 'Miễn phí', max: 24 },
  factTrialNote: { label: 'Ô 4: dòng nhỏ', value: 'Buổi tập đầu tiên', max: 40 },
  aboutLabel: { label: 'Dòng nhỏ phía trên tiêu đề', value: 'Trung tâm bóng đá cộng đồng từ 2022', max: 60 },
  aboutTitle: { label: 'Tiêu đề', value: 'Ngọn lửa nhỏ, sân chơi lớn', max: 80 },
  aboutText: { label: 'Đoạn giới thiệu', value: 'FYFA (Fire Young Football Academy) là trung tâm bóng đá cộng đồng tại Hà Nội, ra đời năm 2022. Mỗi cuối tuần, các con được tập trên sân cỏ cùng huấn luyện viên, chơi với bạn đồng trang lứa và thi đấu ở những giải do chính FYFA tổ chức.', max: 400, long: true },
  aboutStepA: { label: 'Chữ trên ảnh 1', value: 'Tập cùng thầy', max: 30 },
  aboutStepB: { label: 'Chữ trên ảnh 2', value: 'Chơi cùng bạn', max: 30 },
  aboutStepC: { label: 'Chữ trên ảnh 3', value: 'Nâng cúp cùng đội', max: 30 },
  aboutButton: { label: 'Chữ trên nút (tới phần hoạt động)', value: 'Xem hoạt động của FYFA', max: 40 },
  scheduleLabel: { label: 'Dòng nhỏ phía trên tiêu đề', value: 'Hệ thống sân tập tại Hà Nội', max: 60 },
  scheduleTitle: { label: 'Tiêu đề', value: 'Tập ở sân gần nhà', max: 80 },
  scheduleText: { label: 'Dòng giới thiệu', value: 'Bấm vào sân để xem lịch tập, huấn luyện viên và đường tới sân.', max: 240, long: true },
  scheduleCount: { label: 'Chữ sau số sân, cạnh tiêu đề (số sân tự đếm)', value: 'sân đạt chuẩn', max: 30 },
  scheduleAll: { label: 'Chữ trên nút xem tất cả sân (số sân tự thêm)', value: 'Xem tất cả sân tập', max: 30 },
  scheduleButton: { label: 'Chữ trên nút của từng sân', value: 'Xem chi tiết & Bản đồ', max: 40 },
  upcomingTitle: { label: 'Tiêu đề', value: 'Sắp diễn ra', max: 80 },
  stepsTitle: { label: 'Tiêu đề', value: 'Buổi đầu tiên của con', max: 80 },
  classesTitle: { label: 'Tiêu đề', value: 'Mỗi lứa tuổi, một cách dạy', max: 80 },
  shopTitle: { label: 'Tiêu đề', value: 'Cửa hàng FYFA', max: 80 },
  shopText: { label: 'Dòng giới thiệu', value: 'Áo đấu, đồng phục và dụng cụ tập của trung tâm. Đặt online, nhận ngay tại sân vào buổi tập.', max: 240, long: true },
  agesText: { label: 'Dòng phía trên các nhóm tuổi', value: 'Con thuộc nhóm nào? Bấm vào nhóm tuổi để xem ngày sinh.', max: 160 },
  feeTitle: { label: 'Tiêu đề', value: 'Học phí và ưu đãi', max: 80 },
  feeMonth: { label: 'Học phí một tháng', value: '1.000.000đ', max: 30 },
  feePlanA: { label: 'Gói 1', value: 'Đóng 3 tháng | 2.700.000đ | Tặng 10% học phí', max: 120 },
  feePlanB: { label: 'Gói 2', value: 'Đóng 6 tháng | 5.100.000đ | Tặng 15% học phí', max: 120 },
  feePlanC: { label: 'Gói 3', value: 'Đóng 1 năm | 9.600.000đ | Tặng 20% học phí', max: 120 },
  feePlanD: { label: 'Gói 4', value: 'Gói 10 buổi | 1.200.000đ | Học buổi nào trừ buổi ấy', max: 120 },
  feePlanE: { label: 'Gói 5', value: 'Buổi lẻ | 130.000đ | Đóng theo từng buổi', max: 120 },
  feePerkTrial: { label: 'Ưu đãi 1', value: 'Miễn phí buổi tập trải nghiệm đầu tiên', max: 160 },
  feePerkKit: { label: 'Ưu đãi 2', value: 'Tặng một bộ đồng phục FYFA khi đóng từ 3 tháng trở lên', max: 160 },
  feePerkFriend: { label: 'Ưu đãi 3', value: 'Tặng 100.000đ cho mỗi học viên mới bạn giới thiệu', max: 160 },
  feeRule: { label: 'Quy định', value: 'Không bù học phí khi học viên nghỉ vì lý do cá nhân, trừ trường hợp bảo lưu.', max: 240, long: true },
  storiesTitle: { label: 'Tiêu đề', value: 'FYFA trên sân', max: 80 },
  galleryTitle: { label: 'Tiêu đề', value: 'Khoảnh khắc', max: 80 },
  reviewLabel: { label: 'Dòng nhỏ phía trên tiêu đề', value: 'Ý kiến phụ huynh', max: 60 },
  reviewTitle: { label: 'Tiêu đề', value: 'Đánh giá huấn luyện viên', max: 80 },
  reviewText: { label: 'Dòng giới thiệu', value: 'Ý kiến của phụ huynh giúp trung tâm dạy các con tốt hơn.', max: 300, long: true },
  contactLabel: { label: 'Dòng nhỏ phía trên tiêu đề', value: 'Ưu đãi cho học viên mới', max: 60 },
  contactTitle: { label: 'Tiêu đề', value: 'Miễn phí buổi tập đầu tiên', max: 80 },
  contactText: { label: 'Dòng giới thiệu', value: 'Gọi một trong các số dưới đây để chọn sân và hẹn ngày cho con tới tập thử.', max: 240, long: true },
  contactHotlineName: { label: 'Tên dòng số chính (số này sửa ở Thông tin trung tâm)', value: 'Quản lý CLB', max: 40 },
  contactFourName: { label: 'Người liên hệ thứ hai', value: 'Hotline', max: 40 },
  contactFourPhone: { label: 'Số điện thoại thứ hai', value: '0827 946 866', max: 20 },
  contactTwoName: { label: 'Người liên hệ thứ ba', value: 'Thầy Hiệp', max: 40 },
  contactTwoPhone: { label: 'Số điện thoại thứ ba', value: '0911 959 191', max: 20 },
  contactThreeName: { label: 'Người liên hệ thứ tư', value: 'Mai Anh, chăm sóc khách hàng', max: 40 },
  contactThreePhone: { label: 'Số điện thoại thứ tư', value: '0967 306 099', max: 20 },
  posterButton: { label: 'Chữ trên nút xem poster', value: 'Xem poster tuyển sinh', max: 40 },
  trialNote: { label: 'Dòng cạnh nút gọi (dùng chung cho mọi sân)', value: 'Miễn phí buổi tập đầu tiên', max: 80 },
  footerText: { label: 'Đoạn giới thiệu', value: 'Trung tâm bóng đá cộng đồng, đồng hành cùng các cầu thủ nhí Hà Nội từ năm 2022.', max: 240, long: true },
  footerFacebook: { label: 'Chữ trên nút Facebook', value: 'Facebook FYFA', max: 30 },
  footerHours: { label: 'Giờ tập (hiện khi chưa có giờ mở cửa trong cài đặt)', value: 'Thứ 7 và chủ nhật hàng tuần', max: 60 },
  footerSlogan: { label: 'Khẩu hiệu viết tay ở dải cuối', value: 'Football For a Better Future', max: 40 },
  socialFacebook: { label: 'Link Facebook', value: 'https://www.facebook.com/share/19wMWFkZxe/', max: 300, url: true },
  socialYoutube: { label: 'Link YouTube', value: '', max: 300, url: true },
  socialZalo: { label: 'Link Zalo', value: '', max: 300, url: true },
  socialTiktok: { label: 'Link TikTok', value: '', max: 300, url: true },
};

const CLASSES = [
  { name: 'Làm quen với bóng', badge: '5 – 7 tuổi', text: 'Các bài tập như trò chơi, giúp con dạn dĩ và quen chạm bóng.', image: 'asset:cham-bong' },
  { name: 'Kỹ thuật nền tảng', badge: '8 – 11 tuổi', text: 'Dẫn bóng, chuyền, sút và phối hợp trong nhóm nhỏ.', image: 'asset:dan-bong' },
  { name: 'Đồng đội và thi đấu', badge: '12 – 15 tuổi', text: 'Học vị trí, cách di chuyển và chơi có chiến thuật.', image: 'asset:lang-nghe' },
];

/** Các bài hoạt động; images[0] là ảnh chính */
const STORIES = [
  {
    label: 'Giải đấu',
    title: 'FYFA Champions Cup',
    text: 'Giải bóng đá do FYFA tổ chức để học viên được thi đấu, nâng cúp và nhận huy chương cùng đồng đội.',
    images: [
      { image: 'asset:champions-cup', caption: 'Các cầu thủ nhí nhận cúp và huy chương tại FYFA Champions Cup' },
      { image: 'asset:nang-cup', caption: 'Khoảnh khắc nâng cúp' },
      { image: 'asset:cup-nhi', caption: 'Chiếc cúp của cả đội' },
      { image: 'asset:giai-dau', caption: 'Trước giờ bóng lăn' },
    ],
  },
  {
    label: 'Thi đấu',
    title: 'Dặn dò trước giờ ra sân',
    text: 'Huấn luyện viên chia đội, giao vị trí và nhắc các con cách phối hợp trước mỗi trận.',
    images: [
      { image: 'asset:hop-doi', caption: 'Huấn luyện viên trao đổi với các đội trước trận' },
      { image: 'asset:hlv-dan-do', caption: 'Giao vị trí trên bảng chiến thuật' },
      { image: 'asset:lang-nghe', caption: 'Lắng nghe trước giờ ra sân' },
    ],
  },
  {
    label: 'Buổi tập',
    title: 'Cuối tuần trên sân cỏ',
    text: 'Mỗi buổi tập bắt đầu bằng xếp hàng, khởi động và giãn cơ trước khi các con chạm bóng.',
    images: [
      { image: 'asset:dong-doi', caption: 'Học viên FYFA xếp hàng đầu giờ' },
      { image: 'asset:khoi-dong', caption: 'Khởi động cùng nhau' },
      { image: 'asset:gian-co', caption: 'Giãn cơ trước buổi tập' },
      { image: 'asset:xep-hang', caption: 'Tập hợp trên vạch sân' },
    ],
  },
];

const MOMENTS = [
  { image: 'asset:hoang-hon', caption: 'Buổi tập lúc hoàng hôn' },
  { image: 'asset:cham-bong', caption: 'Những cú chạm bóng đầu tiên' },
  { image: 'asset:lop-toi', caption: 'Dặn dò cuối buổi' },
  { image: 'asset:dan-bong', caption: 'Bài tập dẫn bóng' },
  { image: 'asset:cup-nhi', caption: 'Chiếc cúp của cả đội' },
  { image: 'asset:tap-nhom', caption: 'Tập theo nhóm nhỏ' },
  { image: 'asset:san-gamuda', caption: 'Buổi tập tại sân Gamuda Khuyến Lương' },
  { image: 'asset:gian-co', caption: 'Giãn cơ trước buổi tập' },
];

const POSTER = { image: 'asset:poster-tuyen-sinh', caption: 'Poster tuyển sinh FYFA' };

const BANNER = [{ image: 'asset:dong-doi', caption: '' }, { image: 'asset:khoi-dong', caption: '' }];

const STEPS = [
  { title: 'Chọn sân gần nhà', text: 'Xem lịch tập, rồi gọi trung tâm để giữ chỗ cho con.' },
  { title: 'Tới sân tập thử', text: 'Buổi đầu miễn phí. Con mặc đồ thể thao, mang giày và nước uống.' },
  { title: 'Xếp lớp và tập đều', text: 'Con hợp sân, hợp thầy thì trung tâm xếp lớp theo lứa tuổi.' },
];

/** Ghép nội dung Admin đã sửa với nội dung gốc */
export const withDefaults = (saved) => ({
  texts: Object.fromEntries(Object.entries(TEXTS).map(([k, t]) => [k, saved?.texts?.[k] || t.value])),
  classes: saved?.classes ?? CLASSES,
  stories: saved?.stories ?? STORIES,
  moments: saved?.moments ?? MOMENTS,
  poster: saved?.poster ?? POSTER,
  banner: saved?.banner ?? BANNER,
  features: saved?.features ?? STEPS,
});
