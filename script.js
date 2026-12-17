/* =====================================
   DỘNGYỘS WORLD MAP
   ===================================== */

// 지도 생성
const map = L.map('map', {
  center: [37.5665, 126.9780],
  zoom: 13,
  minZoom: 3,
  maxZoom: 19,
  zoomControl: false,
  attributionControl: false,
  scrollWheelZoom: true,
  zoomAnimation: true
});

// 일반지도
const streetMap = L.tileLayer(
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  {
    maxZoom: 19
  }
);

// 위성지도
const satelliteMap = L.tileLayer(
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  {
    maxZoom: 19
  }
);

// 하이브리드 교통정보
const hybridLabels = L.tileLayer(
  'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
  {
    maxZoom: 19
  }
);

// 하이브리드 지명 레이어
const hybridPlaces = L.tileLayer(
  'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
  {
    maxZoom: 19
  }
);

// 기본 위성지도
satelliteMap.addTo(map);


/* =====================================
   지도 모드 전환
   ===================================== */

function changeMap(type) {

  // 기존 레이어 제거
  map.removeLayer(streetMap);
  map.removeLayer(satelliteMap);
  map.removeLayer(hybridLabels);
  map.removeLayer(hybridPlaces);

  if (type === 'street') {

    streetMap.addTo(map);

  } else if (type === 'satellite') {

    satelliteMap.addTo(map);

  } else if (type === 'hybrid') {

    satelliteMap.addTo(map);
    hybridLabels.addTo(map);
    hybridPlaces.addTo(map);

  }

  // 버튼 상태 변경
  document.getElementById('streetBtn')
    .classList.toggle('active', type === 'street');

  document.getElementById('satBtn')
    .classList.toggle('active', type === 'satellite');

  document.getElementById('hybridBtn')
    .classList.toggle('active', type === 'hybrid');
}


/* =====================================
   줌 컨트롤
   ===================================== */

function zoomIn() {
  map.zoomIn();
}

function zoomOut() {
  map.zoomOut();
}


/* =====================================
   홈 위치
   ===================================== */

function resetMap() {

  map.flyTo(
    [37.5665, 126.9780],
    13,
    {
      duration: 1.5
    }
  );

}


/* =====================================
   메뉴 제어
   ===================================== */

const menuBtn = document.getElementById('menuBtn');
const menuPanel = document.getElementById('menuPanel');
const menuUser = document.getElementById('menuUser');

function openMenu() {

  menuPanel.classList.add('open');

  menuBtn.setAttribute('aria-expanded', 'true');
  menuBtn.setAttribute('aria-label', '메뉴 닫기');

}

function closeMenu() {

  menuPanel.classList.remove('open');

  menuBtn.setAttribute('aria-expanded', 'false');
  menuBtn.setAttribute('aria-label', '메뉴 열기');

}

document.addEventListener('click', (e) => {

  if (e.target.closest('#menuBtn')) {

    menuPanel.classList.contains('open')
      ? closeMenu()
      : openMenu();

  } else if (!e.target.closest('#menuPanel')) {

    closeMenu();

  }

});

document.addEventListener('keydown', (e) => {

  if (e.key === 'Escape') {
    closeMenu();
  }

});


/* =====================================
   로그인 상태 표시
   ===================================== */

document.addEventListener('authchange', (e) => {

  const user = e.detail.user;

  if (menuUser) {

    menuUser.textContent = user
      ? user.split('@')[0] + '님'
      : '';

  }

  if (!user) {
    closeMenu();
  }

});


/* =====================================
   실시간 지역명 및 날씨 표시
   ===================================== */

const weatherLocationEl = document.getElementById('weatherLocation');
const weatherIconEl = document.getElementById('weatherIcon');
const weatherTempEl = document.getElementById('weatherTemp');
const weatherDescEl = document.getElementById('weatherDesc');

let weatherTimer = null;

function parseWeatherCode(code, isDay) {
  if (code === 0) return { icon: isDay ? '☀️' : '🌙', text: '맑음' };
  if (code === 1 || code === 2) return { icon: isDay ? '⛅' : '☁️', text: '구름 조금' };
  if (code === 3) return { icon: '☁️', text: '흐림' };
  if (code === 45 || code === 48) return { icon: '🌫️', text: '안개' };
  if (code >= 51 && code <= 67) return { icon: '🌧️', text: '비' };
  if (code >= 71 && code <= 77) return { icon: '❄️', text: '눈' };
  if (code >= 80 && code <= 82) return { icon: '🌦️', text: '소나기' };
  if (code >= 85 && code <= 86) return { icon: '🌨️', text: '눈보라' };
  if (code >= 95) return { icon: '⛈️', text: '뇌우' };
  return { icon: '🌤️', text: '보통' };
}

function formatLocationName(data) {
  if (!data || !data.address) {
    return data && data.name ? data.name : '알 수 없는 위치';
  }

  const addr = data.address;
  const city = addr.city || addr.province || addr.state || addr.county || '';
  const district = addr.borough || addr.district || addr.suburb || addr.town || addr.village || '';

  if (city && district && city !== district) {
    return `${city} ${district}`;
  }
  return city || district || addr.country || '해상 / 미지정 지역';
}

async function updateWeatherAndLocation() {
  const center = map.getCenter();
  const lat = center.lat.toFixed(4);
  const lon = center.lng.toFixed(4);
  const zoom = map.getZoom();

  // 줌 레벨에 맞춰 행정구역 정밀도 조절 (멀리 볼 땐 시/도, 가까이 볼 땐 구/동)
  const geoZoom = zoom <= 6 ? 5 : zoom <= 10 ? 10 : 14;

  try {
    const [weatherRes, geoRes] = await Promise.all([
      fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,is_day`),
      fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=${geoZoom}&accept-language=ko`)
    ]);

    if (!weatherRes.ok) {
      throw new Error('날씨 서버 오류');
    }

    const weatherData = await weatherRes.json();
    const current = weatherData.current;
    const info = parseWeatherCode(current.weather_code, current.is_day);

    weatherIconEl.textContent = info.icon;
    weatherTempEl.textContent = `${Math.round(current.temperature_2m)}°C`;
    weatherDescEl.textContent = info.text;

    if (geoRes.ok) {
      const geoData = await geoRes.json();
      weatherLocationEl.textContent = formatLocationName(geoData);
    } else {
      weatherLocationEl.textContent = '위치 확인 불가';
    }

  } catch (error) {
    console.error(error);
    weatherLocationEl.textContent = '위치 정보 없음';
    weatherIconEl.textContent = '⚠️';
    weatherTempEl.textContent = '--°C';
    weatherDescEl.textContent = '날씨 오류';
  }
}

// 지도 이동 및 줌 완료 시 지역명과 날씨 업데이트 (디바운싱 적용)
map.on('moveend', () => {
  clearTimeout(weatherTimer);
  weatherTimer = setTimeout(updateWeatherAndLocation, 400);
});

// 초기 로드 시 서울 위치 및 날씨 표시
updateWeatherAndLocation();


/* =====================================
   장소 검색
   ===================================== */

document.getElementById('search').addEventListener(
  'keydown',
  async function(e) {

    if (e.key !== 'Enter') return;

    const keyword = this.value.trim();

    if (!keyword) return;

    try {

      const response = await fetch(
        'https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' +
        encodeURIComponent(keyword)
      );

      if (!response.ok) {
        throw new Error('검색 서버 오류');
      }

      const results = await response.json();

      if (results.length > 0) {

        const place = results[0];

        map.flyTo(
          [
            Number(place.lat),
            Number(place.lon)
          ],
          17,
          {
            duration: 1.5
          }
        );

      } else {

        alert('검색 결과가 없습니다.');

      }

    } catch (error) {

      console.error(error);

      alert('검색 오류가 발생했습니다.');

    }

  }
);