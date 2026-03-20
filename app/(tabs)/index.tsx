import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  LayoutAnimation, 
  Platform, 
  UIManager, 
  Alert,
  Keyboard,
  TouchableWithoutFeedback
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';

// --- 1. 기본 설정 ---
// 안드로이드 기기에서 부드러운 레이아웃 애니메이션을 사용하기 위한 필수 설정
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// 사용할 기본 도형 5가지 정의
const SHAPE_TYPES = [
  { id: 'square', icon: 'square', symbol: '■' },
  { id: 'circle', icon: 'ellipse', symbol: '●' },
  { id: 'triangle', icon: 'triangle', symbol: '▲' },
  { id: 'star', icon: 'star', symbol: '★' },
  { id: 'heart', icon: 'heart', symbol: '♥' },
];

// 화면 상단 탭에 보여질 모드 (기본 5종 + 랜덤 셔플)
const UI_MODES = [
  ...SHAPE_TYPES,
  { id: 'random', icon: 'shuffle', symbol: '?' }
];

// 커스텀 색상 선택을 위한 팔레트 (기본 6가지 색상)
const COLOR_PALETTE = [
  '#FF3B30', '#FF9500', '#FFCC00', '#34C759', '#007AFF', '#AF52DE'
];

export default function TaskScreen() {
  // --- 2. 상태(State) 관리 ---
  
  // [데이터 상태] 생성할 개수, 생성된 도형 배열, 선택된 도형 모드
  const [input, setInput] = useState('');
  const [shapesGroups, setShapesGroups] = useState<any[]>([]);
  const [shapeMode, setShapeMode] = useState('square');

  // [UI 상태] 다크모드 여부
  const [isDarkMode, setIsDarkMode] = useState(false);

  // [색상 및 크기 상태] 색상 지정 모드, 선택된 색상, 슬라이더 크기
  const [colorMode, setColorMode] = useState('random');
  const [selectedColor, setSelectedColor] = useState('#007AFF');
  const [shapeSize, setShapeSize] = useState(50);

  // --- 3. 테마(Theme) 설정 ---
  // isDarkMode 값에 따라 화면 전체의 색상이 동적으로 변경
  const theme = {
    light: {
      background: '#ffffff',
      text: '#333333',
      inputBorder: '#007AFF',
      segmentBg: '#EEEEEE',
      statsDetail: '#555555',
      guideText: '#999999',
      shapeBorder: '#000000',
      sliderMaxTrack: '#d3d3d3', 
    },
    dark: {
      background: '#121212',
      text: '#ffffff',
      inputBorder: '#64D2FF',
      segmentBg: '#333333',
      statsDetail: '#bbbbbb',
      guideText: '#777777',
      shapeBorder: '#ffffff',
      sliderMaxTrack: '#555555', 
    },
  };
  const colors = isDarkMode ? theme.dark : theme.light;

  // --- 4. 주요 로직 (Functions) ---

  // 객체가 생성/삭제될 때 애니메이션(Spring) 적용
  const animate = () => {
    LayoutAnimation.configureNext({
      duration: 400,
      create: { type: LayoutAnimation.Types.spring, property: LayoutAnimation.Properties.scaleXY, springDamping: 0.6 },
      update: { type: LayoutAnimation.Types.spring, springDamping: 0.6 },
      delete: { type: LayoutAnimation.Types.easeOut, property: LayoutAnimation.Properties.scaleXY },
    });
  };

  // 1) n개의 도형 생성 (Create)
  const createShapes = () => {
    Keyboard.dismiss(); // 실행 시 키보드 내림

    const n = parseInt(input);
    if (isNaN(n) || n <= 0) return Alert.alert("알림", "1 이상의 숫자를 입력해주세요.");
    if (n > 50) return Alert.alert("주의", "한 번에 50개까지만 생성 가능합니다.");

    animate();
    const newGroup = [];

    // 입력한 숫자 n만큼 반복해서 도형 객체를 만듭니다.
    for (let i = 0; i < n; i++) {
      // 색상 결정 (랜덤 vs 사용자 선택)
      let randomColor = colorMode === 'random' 
        ? `#${Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0')}`
        : selectedColor;

      // 도형 결정 (특정 도형 vs 셔플)
      let assignedType = shapeMode;
      let assignedIcon = 'square';

      if (shapeMode === 'random') {
        const randomShape = SHAPE_TYPES[Math.floor(Math.random() * SHAPE_TYPES.length)];
        assignedType = randomShape.id;
        assignedIcon = randomShape.icon;
      } else {
        const currentShape = SHAPE_TYPES.find(s => s.id === shapeMode);
        assignedType = currentShape!.id;
        assignedIcon = currentShape!.icon;
      }

      newGroup.push({
        id: `${Date.now()}-${Math.random()}-${i}`, // 고유 식별자
        color: randomColor,
        type: assignedType,
        icon: assignedIcon,
      });
    }

    setShapesGroups([...shapesGroups, newGroup]); // 기존 그룹들에 새 그룹 추가
    setInput('');
  };

  // 2) 마지막에 생성한 묶음 전체 취소 (Undo)
  const undo = () => {
    Keyboard.dismiss();
    if (shapesGroups.length === 0) return;
    animate();
    setShapesGroups(shapesGroups.slice(0, -1)); // 마지막 배열 요소 제거
  };

  // 3) 화면 초기화 (Clear)
  const clearAll = () => {
    Keyboard.dismiss();
    if (shapesGroups.length === 0) return;
    animate();
    setShapesGroups([]);
  };

  // 4) 터치한 단일 도형 삭제
  const deleteOne = (id: string) => {
    animate();
    // 전체 그룹을 순회하며 해당 id가 없는 것들만 남기는 방식으로 새로운 그룹 배열 생성
    const newGroups = shapesGroups
      .map(group => group.filter((shape: any) => shape.id !== id))
      .filter(group => group.length > 0);

    setShapesGroups(newGroups);
  };

  // 렌더링 및 통계 계산을 위해 이중 배열을 1차원 배열로 펼침
  const allShapes = shapesGroups.flat();

  // 현재 화면에 있는 도형들의 종류별 개수 통계
  const stats = {
    square: allShapes.filter(s => s.type === 'square').length,
    circle: allShapes.filter(s => s.type === 'circle').length,
    triangle: allShapes.filter(s => s.type === 'triangle').length,
    star: allShapes.filter(s => s.type === 'star').length,
    heart: allShapes.filter(s => s.type === 'heart').length,
  };

  // --- 5. 화면 렌더링 (UI) ---
  return (
    // 빈 공간 터치 시 키보드가 자동으로 내려가도록 처리
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>

        {/* [UI] 우측 상단 다크모드 토글 버튼 */}
        <TouchableOpacity style={styles.themeToggleBtn} onPress={() => setIsDarkMode(!isDarkMode)}>
          <Ionicons name={isDarkMode ? "sunny" : "moon"} 
                    size={28} 
                    color={isDarkMode ? "#FFD700" : "#555"} />
        </TouchableOpacity>

        {/* [UI] 숫자 입력창 */}
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.inputBorder }]}
          value={input}
          onChangeText={setInput}
          placeholder="생성할 개수 입력"
          keyboardType="numeric"
          placeholderTextColor={colors.guideText}
        />

        {/* [UI] 도형 모드 선택 탭 (Segmented Control) */}
        <View style={styles.segmentedWrapper}>
          <View style={[styles.segmentedBackground, { backgroundColor: colors.segmentBg }]}>
            {UI_MODES.map((mode) => (
              <TouchableOpacity
                key={mode.id}
                style={[styles.segmentButton, shapeMode === mode.id && styles.activeSegment]}
                onPress={() => { animate(); setShapeMode(mode.id); }}
              >
                <Ionicons name={mode.icon as any} size={22} color={shapeMode === mode.id ? '#fff' : (isDarkMode ? '#888' : '#aaa')} />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* [UI] 색상 지정 모드 및 팔레트 */}
        <View style={{ marginBottom: 20 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {/* 랜덤 색상 버튼 */}
            <TouchableOpacity
              onPress={() => setColorMode('random')}
              style={{
                paddingHorizontal: 10, paddingVertical: 6,
                backgroundColor: colorMode === 'random' ? '#007AFF' : '#ccc',
                borderRadius: 6
              }}
            >
              <Text style={{ color: '#fff' }}>Random</Text>
            </TouchableOpacity>

            {/* 개별 색상 팔레트 버튼 */}
            {COLOR_PALETTE.map(color => (
              <TouchableOpacity
                key={color}
                onPress={() => { setColorMode('palette'); setSelectedColor(color); }}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  backgroundColor: color,                
                  borderWidth: (colorMode === 'palette' && color === selectedColor) ? 3 : 0,
                  borderColor: colors.text, // 다크모드/라이트모드 글자색에 맞춰 테두리 색상 자동 변경
                }}
              />
            ))}
          </View>
        </View>

        {/* [UI] 슬라이더를 이용한 도형 크기 조절 기능 */}
        <View style={{ marginBottom: 15 }}>
          <Text style={{ color: colors.text }}>도형 크기 설정 : {Math.round(shapeSize)}</Text>
           <Slider
            style={{ width: '100%', height: 40 }}
            minimumValue={30}
            maximumValue={120}
            value={shapeSize}
            onValueChange={(v) => setShapeSize(v)}
            minimumTrackTintColor={colors.inputBorder}       
            maximumTrackTintColor={colors.sliderMaxTrack}    
            thumbTintColor={colors.inputBorder}
          />
        </View>

        {/* [UI] 컨트롤 버튼 3종 (Create, Undo, Clear) */}
        <View style={styles.buttonRow}>
          <TouchableOpacity style={[styles.mainButton, { backgroundColor: '#007AFF' }]} onPress={createShapes}>
            <Text style={styles.buttonText}>Create</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.mainButton, { backgroundColor: 'orange' }]} onPress={undo}>
            <Text style={styles.buttonText}>Undo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.mainButton, { backgroundColor: '#FF3B30' }]} onPress={clearAll}>
            <Text style={styles.buttonText}>Clear</Text>
          </TouchableOpacity>
        </View>

        {/* [UI] 생성된 도형 통계 표시 영역 */}
        <View style={styles.statsContainer}>
          <Text style={[styles.statsTitleText, { color: colors.text }]}>총 {allShapes.length}개</Text>
          {allShapes.length > 0 && (
            <Text style={[styles.statsDetailText, { color: colors.statsDetail }]}>
              ■ {stats.square} ● {stats.circle} ▲ {stats.triangle} ★ {stats.star} ♥ {stats.heart}
            </Text>
          )}
          <Text style={[styles.guideText, { color: colors.guideText }]}>(도형을 터치하면 삭제됩니다)</Text>
        </View>

        {/* [UI] 도형들이 그려지는 스크롤 리스트 */}
        <ScrollView contentContainerStyle={styles.shapeList} keyboardShouldPersistTaps="handled">
          {allShapes.map((shape) => (
            <TouchableOpacity
              key={shape.id}
              onPress={() => deleteOne(shape.id)}
              style={[styles.iconWrapper, { width: shapeSize + 5, height: shapeSize + 5 }]}
            >
              {/* 밑에 깔리는 색상 도형 */}
              <Ionicons
                name={shape.icon}
                size={shapeSize - 4} 
                color={shape.color}
                style={styles.absoluteIcon}
              />
              {/* 윗 레이어를 덮는 빈 공간 테두리 도형 */}
              <Ionicons
                name={`${shape.icon}-outline` as any}
                size={shapeSize}
                color={colors.shapeBorder}
                style={styles.absoluteIcon}
              />
            </TouchableOpacity>
          ))}
        </ScrollView>

      </View>
    </TouchableWithoutFeedback>
  );
}

// --- 6. 스타일(StyleSheet) ---
const styles = StyleSheet.create({
  container: { flex: 1, padding: 25, paddingTop: 80 },
  themeToggleBtn: { position: 'absolute', top: 50, right: 25, zIndex: 10 },
  input: { borderBottomWidth: 2, marginBottom: 20, marginTop: 20, padding: 12, fontSize: 20, textAlign: 'center' },
  segmentedWrapper: { marginBottom: 20 },
  segmentedBackground: { flexDirection: 'row', borderRadius: 15, padding: 5 },
  segmentButton: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  activeSegment: { backgroundColor: '#007AFF' },
  buttonRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  mainButton: { flex: 1, marginHorizontal: 4, paddingVertical: 12, borderRadius: 10, alignItems: 'center', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.2, shadowRadius: 1.5 },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  statsContainer: { alignItems: 'center', marginBottom: 15 },
  statsTitleText: { fontSize: 18, fontWeight: 'bold', marginBottom: 4 },
  statsDetailText: { fontSize: 14, marginBottom: 4 },
  guideText: { fontSize: 12 },
  shapeList: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center', paddingBottom: 50 },
  iconWrapper: { justifyContent: 'center', alignItems: 'center' },
  absoluteIcon: { position: 'absolute' }
});