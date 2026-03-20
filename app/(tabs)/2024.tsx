import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Dimensions, 
  SafeAreaView, 
  Alert 
} from 'react-native';

const GRID_SIZE = 6;
const { width } = Dimensions.get('window');
const BOARD_PADDING = 10;
const TILE_MARGIN = 4;
// 6x6 이므로 화면 너비에 맞춰 타일 크기를 계산합니다.
const TILE_SIZE = (width - BOARD_PADDING * 2 - TILE_MARGIN * (GRID_SIZE * 2)) / GRID_SIZE;

// 🎨 타일 색상 팔레트
const TILE_COLORS: { [key: number]: { bg: string, text: string } } = {
  0: { bg: '#cdc1b4', text: '#776e65' },
  2: { bg: '#eee4da', text: '#776e65' },
  4: { bg: '#ede0c8', text: '#776e65' },
  8: { bg: '#f2b179', text: '#f9f6f2' },
  16: { bg: '#f59563', text: '#f9f6f2' },
  32: { bg: '#f67c5f', text: '#f9f6f2' },
  64: { bg: '#f65e3b', text: '#f9f6f2' },
  128: { bg: '#edcf72', text: '#f9f6f2' },
  256: { bg: '#edcc61', text: '#f9f6f2' },
  512: { bg: '#edc850', text: '#f9f6f2' },
  1024: { bg: '#edc53f', text: '#f9f6f2' },
  2048: { bg: '#edc22e', text: '#f9f6f2' },
  4096: { bg: '#3c3a32', text: '#f9f6f2' }
};

export default function Game6x6Screen() {
  const [board, setBoard] = useState<number[][]>([]);
  const [score, setScore] = useState<number>(0);
  const [gameOver, setGameOver] = useState<boolean>(false);

  // 스와이프 인식을 위한 터치 좌표 저장
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);

  // --- 1. 게임 초기화 ---
  const initGame = () => {
    let emptyBoard = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0));
    setScore(0);
    setGameOver(false);
    // 처음에 숫자 2개를 무작위로 생성
    emptyBoard = addRandomTile(addRandomTile(emptyBoard));
    setBoard(emptyBoard);
  };

  useEffect(() => {
    initGame();
  }, []);

  // --- 2. 무작위 타일 생성 (2 또는 4) ---
  const addRandomTile = (currentBoard: number[][]) => {
    let emptyCells: { r: number, c: number }[] = [];
    currentBoard.forEach((row, r) => {
      row.forEach((val, c) => {
        if (val === 0) emptyCells.push({ r, c });
      });
    });

    if (emptyCells.length === 0) return currentBoard;

    const randomIndex = Math.floor(Math.random() * emptyCells.length);
    const { r, c } = emptyCells[randomIndex];
    
    const newBoard = currentBoard.map(row => [...row]);
    newBoard[r][c] = Math.random() < 0.9 ? 2 : 4; // 90% 확률로 2, 10% 확률로 4
    return newBoard;
  };

  // --- 3. 스와이프(제스처) 감지 ---
  const handleTouchStart = (e: any) => {
    touchStartX.current = e.nativeEvent.pageX;
    touchStartY.current = e.nativeEvent.pageY;
  };

  const handleTouchEnd = (e: any) => {
    if (gameOver) return;

    const touchEndX = e.nativeEvent.pageX;
    const touchEndY = e.nativeEvent.pageY;
    
    const dx = touchEndX - touchStartX.current;
    const dy = touchEndY - touchStartY.current;

    // 움직임이 30px 이상일 때만 스와이프로 인정
    if (Math.abs(dx) > 30 || Math.abs(dy) > 30) {
      if (Math.abs(dx) > Math.abs(dy)) {
        move(dx > 0 ? 'RIGHT' : 'LEFT');
      } else {
        move(dy > 0 ? 'DOWN' : 'UP');
      }
    }
  };

  // --- 4. 핵심 게임 로직 (이동 및 병합) ---
  const move = (direction: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT') => {
    let newBoard = board.map(row => [...row]);
    let hasChanged = false;
    let earnedScore = 0;

    // 왼쪽으로 미는 로직을 기본으로 하고, 방향에 따라 보드를 회전시켜 재사용
    const slideAndMerge = (row: number[]) => {
      // 1. 0(빈칸) 제거해서 숫자들만 모음
      let nums = row.filter(val => val !== 0); 
      // 2. 인접한 같은 숫자 합치기
      for (let i = 0; i < nums.length - 1; i++) {
        if (nums[i] === nums[i + 1]) {
          nums[i] *= 2;
          earnedScore += nums[i];
          nums.splice(i + 1, 1); // 합친 숫자는 지움
        }
      }
      // 3. 다시 6칸(GRID_SIZE)으로 맞추고 남은 칸은 0으로 채움
      while (nums.length < GRID_SIZE) nums.push(0);
      return nums;
    };

    // 보드 회전 함수 (로직 단순화를 위해)
    const rotate = (matrix: number[][]) => {
      return matrix[0].map((val, index) => matrix.map(row => row[index]).reverse());
    };

    // 방향에 따른 회전 처리
    if (direction === 'RIGHT') newBoard = newBoard.map(row => row.reverse());
    if (direction === 'UP') newBoard = rotate(rotate(rotate(newBoard)));
    if (direction === 'DOWN') newBoard = rotate(newBoard);

    // 왼쪽으로 슬라이드 병합 수행
    for (let r = 0; r < GRID_SIZE; r++) {
      const oldRow = newBoard[r].join(',');
      newBoard[r] = slideAndMerge(newBoard[r]);
      if (oldRow !== newBoard[r].join(',')) hasChanged = true;
    }

    // 보드를 원래 방향으로 원상복구
    if (direction === 'RIGHT') newBoard = newBoard.map(row => row.reverse());
    if (direction === 'UP') newBoard = rotate(newBoard);
    if (direction === 'DOWN') newBoard = rotate(rotate(rotate(newBoard)));

    // 타일이 움직였다면 새로운 타일 추가 및 상태 업데이트
    if (hasChanged) {
      newBoard = addRandomTile(newBoard);
      setBoard(newBoard);
      setScore(prev => prev + earnedScore);
      checkGameOver(newBoard);
    }
  };

  // --- 5. 게임 오버 체크 ---
  const checkGameOver = (currentBoard: number[][]) => {
    // 1. 빈 칸이 하나라도 있으면 진행 가능
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (currentBoard[r][c] === 0) return;
      }
    }
    // 2. 가로/세로로 인접한 같은 숫자가 있는지 확인
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (c < GRID_SIZE - 1 && currentBoard[r][c] === currentBoard[r][c + 1]) return;
        if (r < GRID_SIZE - 1 && currentBoard[r][c] === currentBoard[r + 1][c]) return;
      }
    }
    setGameOver(true);
    Alert.alert("게임 오버!", `최종 점수: ${score}`, [{ text: "다시 하기", onPress: initGame }]);
  };

  // --- 6. 화면 렌더링 ---
  if (board.length === 0) return null; // 초기화 전 렌더링 방지

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>6x6 PUZZLE</Text>
          <Text style={styles.subtitle}>숫자를 밀어서 합치세요!</Text>
        </View>
        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>SCORE</Text>
          <Text style={styles.scoreValue}>{score}</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.resetButton} onPress={initGame}>
        <Text style={styles.resetButtonText}>새 게임 시작</Text>
      </TouchableOpacity>

      {/* 게임 보드 영역 (터치 제스처 감지) */}
      <View 
        style={styles.board}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {board.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.row}>
            {row.map((cellValue, colIndex) => {
              // 해당 숫자에 맞는 색상 가져오기 (없으면 기본 4096+ 색상)
              const cellStyle = TILE_COLORS[cellValue] || TILE_COLORS[4096];
              
              return (
                <View 
                  key={`${rowIndex}-${colIndex}`} 
                  style={[styles.tile, { backgroundColor: cellStyle.bg }]}
                >
                  <Text style={[
                    styles.tileText, 
                    { color: cellStyle.text },
                    // 숫자가 커지면 글씨 크기를 약간 줄임
                    cellValue > 1000 && { fontSize: 16 }
                  ]}>
                    {cellValue !== 0 ? cellValue : ''}
                  </Text>
                </View>
              );
            })}
          </View>
        ))}
        
        {/* 게임 오버 시 반투명 오버레이 */}
        {gameOver && (
          <View style={styles.gameOverOverlay}>
            <Text style={styles.gameOverText}>Game Over!</Text>
          </View>
        )}
      </View>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#faf8ef', alignItems: 'center', paddingTop: 40 },
  header: { flexDirection: 'row', width: width - 40, justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 32, fontWeight: 'bold', color: '#776e65' },
  subtitle: { fontSize: 14, color: '#776e65', marginTop: 5 },
  
  scoreBox: { backgroundColor: '#bbada0', paddingVertical: 8, paddingHorizontal: 20, borderRadius: 8, alignItems: 'center' },
  scoreLabel: { color: '#eee4da', fontSize: 12, fontWeight: 'bold' },
  scoreValue: { color: '#ffffff', fontSize: 20, fontWeight: 'bold' },
  
  resetButton: { backgroundColor: '#8f7a66', paddingVertical: 12, paddingHorizontal: 30, borderRadius: 8, marginBottom: 30 },
  resetButtonText: { color: '#f9f6f2', fontSize: 16, fontWeight: 'bold' },

  board: { 
    backgroundColor: '#bbada0', 
    padding: BOARD_PADDING, 
    borderRadius: 10,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row' },
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    margin: TILE_MARGIN,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tileText: { fontSize: 22, fontWeight: 'bold' },

  gameOverOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(238, 228, 218, 0.73)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  gameOverText: { fontSize: 40, fontWeight: 'bold', color: '#776e65' }
});