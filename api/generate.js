/* STREAMING_CHUNK:Configuring serverless request handler and CORS headers... / /*
* Vercel Serverless API Handler (/api/generate)
* 나이스 Open API 및 날씨/대기질 API 프록시 백엔드 엔드포인트
/ export default async function handler(req, res) { // CORS 헤더 설정 res.setHeader('Access-Control-Allow-Credentials', 'true'); res.setHeader('Access-Control-Allow-Origin', '');
res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');
if (req.method === 'OPTIONS') {
return res.status(200).end();
}
/* STREAMING_CHUNK:Parsing request parameters and routing target API... */
try {
// GET 요청 파라미터 또는 POST 요청 바디 파싱
const params = req.method === 'POST' ? req.body : req.query;
const { type, apiKey = 'sample' } = params;
 if (!type) {
    return res.status(400).json({ error: '요청 타입(type) 파라미터가 필요합니다.' });
}

/* STREAMING_CHUNK:Fetching school information from NEIS API... */
if (type === 'schoolSearch') {
    const { officeCode, schoolName } = params;
    if (!officeCode || !schoolName) {
        return res.status(400).json({ error: 'officeCode와 schoolName이 필요합니다.' });
    }
    const url = `https://open.neis.go.kr/hub/schoolInfo?KEY=${apiKey}&Type=json&pIndex=1&pSize=20&ATPT_OFCDC_SC_CODE=${officeCode}&SCHUL_NM=${encodeURIComponent(schoolName)}`;
    const response = await fetch(url);
    const data = await response.json();
    return res.status(200).json(data);
}

/* STREAMING_CHUNK:Fetching meal plan data from NEIS API... */
if (type === 'meal') {
    const { officeCode, schoolCode, fromDate, toDate } = params;
    if (!officeCode || !schoolCode || !fromDate || !toDate) {
        return res.status(400).json({ error: '급식 조회를 위한 필수 파라미터가 누락되었습니다.' });
    }
    const url = `https://open.neis.go.kr/hub/mealServiceDietInfo?KEY=${apiKey}&Type=json&pIndex=1&pSize=100&ATPT_OFCDC_SC_CODE=${officeCode}&SD_SCHUL_CODE=${schoolCode}&MLSV_FROM_YMD=${fromDate}&MLSV_TO_YMD=${toDate}`;
    const response = await fetch(url);
    const data = await response.json();
    return res.status(200).json(data);
}

/* STREAMING_CHUNK:Fetching timetable and schedule data from NEIS API... */
if (type === 'timetable') {
    const { officeCode, schoolCode, schoolType, yearMonthDay, grade, classNum } = params;
    let apiEndpoint = 'hisTimetable'; // 기본값 고등학교
    if (schoolType === '초등학교') apiEndpoint = 'elsTimetable';
    else if (schoolType === '중학교') apiEndpoint = 'misTimetable';
    else if (schoolType === '특수학교') apiEndpoint = 'spsTimetable';

    const url = `https://open.neis.go.kr/hub/${apiEndpoint}?KEY=${apiKey}&Type=json&pIndex=1&pSize=100&ATPT_OFCDC_SC_CODE=${officeCode}&SD_SCHUL_CODE=${schoolCode}&ALL_TI_YMD=${yearMonthDay}&GRADE=${grade}&CLASS_NM=${classNum}`;
    const response = await fetch(url);
    const data = await response.json();
    return res.status(200).json(data);
}

if (type === 'schedule') {
    const { officeCode, schoolCode, fromDate, toDate } = params;
    const url = `https://open.neis.go.kr/hub/SchoolSchedule?KEY=${apiKey}&Type=json&pIndex=1&pSize=100&ATPT_OFCDC_SC_CODE=${officeCode}&SD_SCHUL_CODE=${schoolCode}&AA_FROM_YMD=${fromDate}&AA_TO_YMD=${toDate}`;
    const response = await fetch(url);
    const data = await response.json();
    return res.status(200).json(data);
}

/* STREAMING_CHUNK:Fetching weather and air quality from Open-Meteo API... */
if (type === 'weather') {
    const { lat, lon } = params;
    if (!lat || !lon) {
        return res.status(400).json({ error: '위도(lat)와 경도(lon) 정보가 필요합니다.' });
    }

    // 실시간 기상 데이터와 미세먼지 데이터를 동시 요청
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=Asia%2FTokyo`;
    const airQualityUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=pm10,pm2_5&timezone=Asia%2FTokyo`;

    const [weatherRes, airRes] = await Promise.all([
        fetch(weatherUrl).then(r => r.json()),
        fetch(airQualityUrl).then(r => r.json())
    ]);

    return res.status(200).json({
        weather: weatherRes.current || null,
        airQuality: airRes.current || null,
        timestamp: new Date().toISOString()
    });
}

return res.status(400).json({ error: '알 수 없는 요청 타입(type)입니다.' });

} catch (error) {
/* STREAMING_CHUNK:Formatting response payload and returning JSON... */
console.error('API Handler Error:', error);
return res.status(500).json({
error: '서버 내부 오류가 발생했습니다.',
details: error.message
});
}
}