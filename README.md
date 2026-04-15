# AIM App — 도형·색상 에임 트레이너

<p align="left">
  <img src="https://img.shields.io/badge/Expo-SDK-000020?logo=expo&logoColor=white" />
  <img src="https://img.shields.io/badge/React_Native-TypeScript-61DAFB?logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/Platform-iOS%20%7C%20Android-lightgrey" />
</p>

---

## 📌 프로젝트 개요

**AIM App**은 Expo(React Native) 기반의 모바일 에임 트레이닝 앱입니다.  
5가지 도형(사각형·원·삼각형·별·하트)과 사용자 지정 색상을 조합하여  
슬라이더로 크기를 조절하고, 랜덤 셔플 모드로 반응 속도를 훈련할 수 있습니다.

---

## 🎯 주요 기능

| 기능 | 설명 |
|------|------|
| 도형 선택 | ■ 사각형 / ● 원 / ▲ 삼각형 / ★ 별 / ♥ 하트 |
| 랜덤 셔플 | 도형·색상을 무작위로 변경하는 훈련 모드 |
| 색상 커스터마이징 | 6가지 기본 팔레트 + 슬라이더 기반 색상 선택 |
| 크기 조절 | Slider 컴포넌트로 도형 크기 실시간 변경 |
| 부드러운 애니메이션 | LayoutAnimation으로 iOS/Android 전환 효과 |

---

## 📁 파일 구조

```
aim-app/
├── app/
│   ├── (tabs)/
│   │   ├── index.tsx       # 메인 에임 트레이너 화면
│   │   ├── _layout.tsx     # 탭 네비게이션 설정
│   │   ├── 2024.tsx        # 보조 화면
│   │   └── hw2.tsx         # 보조 화면
│   ├── _layout.tsx         # 루트 레이아웃
│   └── modal.tsx           # 모달 화면
├── components/             # 공용 UI 컴포넌트
├── constants/              # 테마·색상 상수
├── hooks/                  # 커스텀 훅 (색상 스키마 등)
├── assets/images/          # 아이콘·스플래시 이미지
├── app.json                # Expo 앱 설정
└── package.json
```

---

## 🚀 실행 방법

```bash
# 1. 의존성 설치
npm install

# 2. 개발 서버 시작
npx expo start
```

출력된 QR 코드를 Expo Go 앱으로 스캔하거나 Android 에뮬레이터 / iOS 시뮬레이터에서 실행하세요.

---

## 🛠 기술 스택

- **Framework**: Expo SDK (React Native)
- **언어**: TypeScript
- **라우팅**: Expo Router (파일 기반)
- **UI**: React Native Core + Ionicons + @react-native-community/slider
- **스타일**: StyleSheet (React Native)

---

## 👤 개발자

**westjun1021** — Mobile App Developer  
Email: tjwns4603@gmail.com
