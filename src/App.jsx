import { useState, useEffect } from 'react';
import { ref, onValue, set, remove } from 'firebase/database';
import { db } from './firebase';
import './App.css';

// 공공데이터포털에서 발급받은 '일반 인증키(Encoding)'를 입력하세요
const SERVICE_KEY = "d0b4b2eefefaa0f6f372d3b29ce5da6aa66e69ae711ce96c163f21aa23f0150d";

const AREA_CODES = [
  { code: '1', name: '서울' },
  { code: '2', name: '인천' },
  { code: '3', name: '대전' },
  { code: '4', name: '대구' },
  { code: '5', name: '광주' },
  { code: '6', name: '부산' },
  { code: '7', name: '울산' },
  { code: '8', name: '세종' },
  { code: '31', name: '경기도' },
  { code: '32', name: '강원특별자치도' },
  { code: '33', name: '충청북도' },
  { code: '34', name: '충청남도' },
  { code: '35', name: '경상북도' },
  { code: '36', name: '경상남도' },
  { code: '37', name: '전북특별자치도' },
  { code: '38', name: '전라남도' },
  { code: '39', name: '제주도' },
];

function App() {
  const [selectedArea, setSelectedArea] = useState('1');
  const [tourList, setTourList] = useState([]);
  const [bookmarks, setBookmarks] = useState({});
  const [activeTab, setActiveTab] = useState('search');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const bookmarksRef = ref(db, 'bookmarks');
    const unsubscribe = onValue(bookmarksRef, (snapshot) => {
      const data = snapshot.val();
      setBookmarks(data || {});
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    fetchTourData(selectedArea);
  }, [selectedArea]);

  const fetchTourData = async (areaCode) => {
    setLoading(true);
    setError(null);
    try {
      const baseUrl = 'https://apis.data.go.kr/B551011/KorService2/areaBasedList2';
      const queryParams = new URLSearchParams({
        numOfRows: '20',
        pageNo: '1',
        MobileOS: 'ETC',
        MobileApp: 'TourBookmarkApp',
        _type: 'json',
        arrange: 'O',
        areaCode: areaCode,
      });

      const requestUrl = `${baseUrl}?serviceKey=${SERVICE_KEY}&${queryParams.toString()}`;
      const response = await fetch(requestUrl);
      if (!response.ok) {
        throw new Error(`HTTP 오류: ${response.status}`);
      }

      const json = await response.json();
      const items = json?.response?.body?.items?.item || [];
      setTourList(Array.isArray(items) ? items : [items]);
    } catch (err) {
      console.error(err);
      setError('관광정보를 불러오지 못했습니다. API 인증키 또는 네트워크 상태를 확인해주세요.');
    } finally {
      setLoading(false);
    }
  };

  const toggleBookmark = async (item) => {
    const contentId = item.contentid;
    const itemRef = ref(db, `bookmarks/${contentId}`);

    try {
      if (bookmarks[contentId]) {
        await remove(itemRef);
      } else {
        await set(itemRef, {
          contentid: item.contentid,
          title: item.title,
          addr1: item.addr1 || '주소 정보 없음',
          firstimage: item.firstimage ? item.firstimage.replace('http://', 'https://') : '',
          areacode: item.areacode || selectedArea,
          savedAt: new Date().toISOString()
        });
      }
    } catch (err) {
      alert('Firebase 저장 중 오류가 발생했습니다: ' + err.message);
    }
  };

  const bookmarkArray = Object.values(bookmarks);
  const displayList = activeTab === 'search' ? tourList : bookmarkArray;

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>🇰🇷 대한민국 구석구석 관광지 탐색</h1>
        <p>지역별 관광지를 조회하고 나만의 여행 보관함에 저장하세요.</p>

        <div className="tab-group">
          <button
            className={`tab-btn ${activeTab === 'search' ? 'active' : ''}`}
            onClick={() => setActiveTab('search')}
          >
            🔍 지역별 관광조회
          </button>
          <button
            className={`tab-btn ${activeTab === 'bookmarks' ? 'active' : ''}`}
            onClick={() => setActiveTab('bookmarks')}
          >
            ❤️ 내 찜 보관함 ({bookmarkArray.length})
          </button>
        </div>
      </header>

      {activeTab === 'search' && (
        <section className="filter-section">
          <label htmlFor="area-select">조회할 지역 선택: </label>
          <select
            id="area-select"
            value={selectedArea}
            onChange={(e) => setSelectedArea(e.target.value)}
          >
            {AREA_CODES.map((area) => (
              <option key={area.code} value={area.code}>
                {area.name}
              </option>
            ))}
          </select>
        </section>
      )}

      <main className="content-section">
        {loading && activeTab === 'search' && (
          <div className="status-box">관광정보를 불러오는 중입니다...</div>
        )}

        {error && activeTab === 'search' && (
          <div className="status-box error">{error}</div>
        )}

        {!loading && displayList.length === 0 && (
          <div className="status-box">
            {activeTab === 'search'
              ? '표시할 관광정보가 없습니다.'
              : '아직 찜한 관광지가 없습니다. 마음에 드는 관광지를 찜해보세요!'}
          </div>
        )}

        <div className="card-grid">
          {displayList.map((item) => {
            const isBookmarked = Boolean(bookmarks[item.contentid]);
            const imageUrl = item.firstimage ? item.firstimage.replace('http://', 'https://') : '';

            return (
              <article key={item.contentid} className="tour-card">
                <div className="image-wrapper">
                  {imageUrl ? (
                    <img src={imageUrl} alt={item.title} loading="lazy" />
                  ) : (
                    <div className="no-image">이미지 없음</div>
                  )}
                  <button
                    className={`bookmark-btn ${isBookmarked ? 'bookmarked' : ''}`}
                    onClick={() => toggleBookmark(item)}
                  >
                    {isBookmarked ? '❤️ 찜 완료' : '🤍 찜하기'}
                  </button>
                </div>
                <div className="card-body">
                  <h3 className="card-title">{item.title}</h3>
                  <p className="card-addr">{item.addr1 || '상세 주소 미제공'}</p>
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </div>
  );
}

export default App;