import { useEffect, useRef, useState } from 'react';
import { Dimensions, Modal, StatusBar, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';

import { ThemedView } from '@/components/themed-view';

// 独立的数独棋盘组件
interface SudokuBoardProps {
  board: Board;
  activeCell?: {row: number, col: number} | null;
  conflictCells?: Set<string>;
  lockedNum?: number | null;
  isExploring?: boolean;
  exploringCell?: {row: number, col: number} | null;
  onCellPress?: (row: number, col: number) => void;
  onCellLongPress?: (row: number, col: number) => void;
  cellStyles?: (row: number, col: number) => ViewStyle;
  cellRender?: (cell: Cell, row: number, col: number) => React.ReactNode;
}

const SudokuBoard: React.FC<SudokuBoardProps> = ({
  board,
  activeCell,
  conflictCells = new Set(),
  lockedNum,
  isExploring = false,
  exploringCell,
  onCellPress,
  onCellLongPress,
  cellStyles,
  cellRender,
}) => {
  return (
    <View style={styles.board}>
      {/* 三行宫格 */}
      {[0, 1, 2].map(boxRow => (
        <View key={boxRow} style={styles.boxRow}>
          {/* 每行三个宫格 */}
          {[0, 1, 2].map(boxCol => (
            <View key={boxCol} style={styles.box}>
              {/* 每个宫格内的3x3小格子 - 两层弹性布局 */}
              {[0, 1, 2].map(cellRow => (
                <View key={cellRow} style={styles.cellRow}>
                  {[0, 1, 2].map(cellCol => {
                    const rowIndex = boxRow * 3 + cellRow;
                    const colIndex = boxCol * 3 + cellCol;
                    const cell = board[rowIndex][colIndex];

                    const defaultCellStyles = [
                      styles.cell,
                      // 激活状态
                      activeCell?.row === rowIndex && activeCell?.col === colIndex && styles.activeCell,
                      // 冲突状态
                      conflictCells.has(`${rowIndex}-${colIndex}`) && styles.conflictCell,
                      // 自定义样式
                      cellStyles?.(rowIndex, colIndex),
                    ];

                    return (
                      <TouchableOpacity
                        key={`${rowIndex}-${colIndex}`}
                        style={defaultCellStyles}
                        onPress={() => onCellPress?.(rowIndex, colIndex)}
                        onLongPress={() => onCellLongPress?.(rowIndex, colIndex)}
                      >
                        {cellRender ? (
                          cellRender(cell, rowIndex, colIndex)
                        ) : (
                          cell.value ? (
                            <Text style={[styles.cellText, cell.isFixed && styles.fixedText]}>
                              {cell.value}
                            </Text>
                          ) : (
                            <View style={styles.candidatesContainer}>
                              {/* 候选数也使用两层弹性布局 */}
                              {[0, 1, 2].map(candidateRow => (
                                <View key={candidateRow} style={styles.candidateRow}>
                                  {[0, 1, 2].map(candidateCol => {
                                    const numIndex = candidateRow * 3 + candidateCol;
                                    return (
                                      <View key={candidateCol} style={[
                                        styles.candidateCell,
                                        cell.candidates[numIndex] && lockedNum === numIndex + 1 && styles.highlightedCandidate
                                      ]}>
                                        <Text style={[
                                          styles.candidateText,
                                          cell.candidates[numIndex] && lockedNum === numIndex + 1 && styles.highlightedCandidateText
                                        ]}>
                                          {cell.candidates[numIndex] ? (numIndex + 1).toString() : ''}
                                        </Text>
                                      </View>
                                    );
                                  })}
                                </View>
                              ))}
                            </View>
                          )
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
};

// 数据结构定义
type Cell = {
  value: number | null;
  isFixed: boolean;
  candidates: boolean[];
};

type Board = Cell[][];

type StackItem = {
  board: Board;
  assumedCandidate: { row: number; col: number; num: number } | null;
};

// 简单的初始谜题（暂时使用固定谜题）
const initialPuzzle = [
  [5, 3, null, null, 7, null, null, null, null],
  [6, null, null, 1, 9, 5, null, null, null],
  [null, 9, 8, null, null, null, null, 6, null],
  [8, null, null, null, 6, null, null, null, 3],
  [4, null, null, 8, null, 3, null, null, 1],
  [7, null, null, null, 2, null, null, null, 6],
  [null, 6, null, null, null, null, 2, 8, null],
  [null, null, null, 4, 1, 9, null, null, 5],
  [null, null, null, null, 8, null, null, 7, 9],
];

// 标准答案
const solution = [
  [5, 3, 4, 6, 7, 8, 9, 1, 2],
  [6, 7, 2, 1, 9, 5, 3, 4, 8],
  [1, 9, 8, 3, 4, 2, 5, 6, 7],
  [8, 5, 9, 7, 6, 1, 4, 2, 3],
  [4, 2, 6, 8, 5, 3, 7, 9, 1],
  [7, 1, 3, 9, 2, 4, 8, 5, 6],
  [9, 6, 1, 5, 3, 7, 2, 8, 4],
  [2, 8, 7, 4, 1, 9, 6, 3, 5],
  [3, 4, 5, 2, 8, 6, 1, 7, 9],
];

// 初始化棋盘
const initializeBoard = (puzzle: (number | null)[][]): Board => {
  return puzzle.map(row =>
    row.map(value => ({
      value,
      isFixed: value !== null,
      candidates: Array(9).fill(false), // 初始状态下所有候选数都为空
    }))
  );
};

export default function HomeScreen() {
  // 游戏状态
  const [board, setBoard] = useState<Board>(() => initializeBoard(initialPuzzle));
  const [activeCell, setActiveCell] = useState<{row: number, col: number} | null>(null);
  const [lockedNum, setLockedNum] = useState<number | null>(null);
  const [isNoteMode, setIsNoteMode] = useState(false);
  const [stack, setStack] = useState<StackItem[]>([]);
  const [timer, setTimer] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [gameStatus, setGameStatus] = useState<'playing' | 'won' | 'failed'>('playing');
  const [conflictCells, setConflictCells] = useState<Set<string>>(new Set());
  const [isExploring, setIsExploring] = useState(false);
  const [exploringCell, setExploringCell] = useState<{row: number, col: number} | null>(null);
  const [boardContainerLayout, setBoardContainerLayout] = useState<{x: number, y: number, width: number, height: number} | null>(null);
  const boardContainerRef = useRef<View>(null);

  // 计时器
  useEffect(() => {
    if (!isPaused && gameStatus === 'playing') {
      const interval = setInterval(() => {
        setTimer(prev => prev + 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [isPaused, gameStatus]);

  // 格式化时间
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <ThemedView style={styles.innerContainer}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.timer}>{formatTime(timer)}</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity style={styles.headerButton} onPress={() => setIsPaused(true)}>
            <Text style={styles.headerIcon}>⏸️</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerButton} onPress={() => {
            setBoard(initializeBoard(initialPuzzle));
            setActiveCell(null);
            setLockedNum(null);
            setStack([]);
            setTimer(0);
            setGameStatus('playing');
            setConflictCells(new Set());
          }}>
            <Text style={styles.headerIcon}>🔄</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 回滚stack显示 */}
      {stack.length > 0 && (
        <View style={styles.stackContainer}>
          {stack.map((_, index) => (
            <TouchableOpacity
              key={index}
              style={[styles.stackItem, { backgroundColor: `hsl(${index * 30}, 70%, 50%)` }]}
              onPress={() => {
                // 回滚到对应状态
                const targetState = stack[index];
                setBoard(targetState.board);
                setStack(stack.slice(0, index));
              }}
            />
          ))}
        </View>
      )}

      {/* 棋盘 */}
      <View
        ref={boardContainerRef}
        style={styles.boardContainer}
        onLayout={(event) => {
          const { x, y, width, height } = event.nativeEvent.layout;
          setBoardContainerLayout({ x, y, width, height });
        }}
      >
        <SudokuBoard
          board={board}
          activeCell={activeCell}
          conflictCells={conflictCells}
          lockedNum={lockedNum}
          onCellPress={(row, col) => {
            const cell = board[row][col];
            if (isExploring) {
              // 探索模式：选择格子显示候选数
              if (!cell.isFixed && cell.value === null) {
                setExploringCell({ row, col });
              }
            } else if (!cell.isFixed) {
              if (lockedNum !== null) {
                // 如果有锁定的数字，直接填入
                setActiveCell({ row, col });
                // 模拟点击数字按钮的逻辑
                const num = lockedNum;
                if (isNoteMode) {
                  // 标记模式：切换候选数
                  const newBoard = board.map((r, ri) =>
                    r.map((c, ci) => {
                      if (ri === row && ci === col) {
                        const newCandidates = [...c.candidates];
                        newCandidates[num - 1] = !newCandidates[num - 1];
                        return { ...c, candidates: newCandidates };
                      }
                      return c;
                    })
                  );
                  setBoard(newBoard);
                } else {
                  // 填充模式
                  // 先检查是否是正确答案（非探索模式）
                  if (stack.length === 0) {
                    const correctAnswer = solution[row][col];
                    if (num !== correctAnswer) {
                      setGameStatus('failed');
                      return;
                    }
                  }

                  // 检查是否有冲突（探索模式）
                  const tempBoard = board.map((r, ri) =>
                    r.map((c, ci) => {
                      if (ri === row && ci === col) {
                        return { ...c, value: num };
                      }
                      return c;
                    })
                  );

                  const hasConflict = checkConflict(tempBoard, row, col);
                  if (hasConflict) {
                    if (stack.length > 0) {
                      // 探索模式：显示冲突警告
                      const conflictKey = `${row}-${col}`;
                      setConflictCells(new Set([conflictKey]));

                      // 2秒后清除冲突警告
                      setTimeout(() => {
                        setConflictCells(new Set());
                      }, 2000);
                      return; // 不允许填入冲突数字
                    } else {
                      // 非探索模式：游戏失败
                      setGameStatus('failed');
                      return;
                    }
                  }

                  // 没有冲突，正常填入
                  const newBoard = board.map((r, ri) =>
                    r.map((c, ci) => {
                      if (ri === row && ci === col) {
                        return { ...c, value: num, candidates: Array(9).fill(false) };
                      }
                      return c;
                    })
                  );
                  setBoard(newBoard);

                  // 如果是探索模式，开始记录
                  if (stack.length === 0) {
                    setStack([{ board: newBoard, assumedCandidate: { row, col, num } }]);
                  }

                  // 检查胜利
                  const isComplete = newBoard.every(r => r.every(c => c.value !== null));
                  const hasNoConflicts = newBoard.every((r, ri) =>
                    r.every((c, ci) => !checkConflict(newBoard, ri, ci))
                  );
                  if (isComplete && hasNoConflicts) {
                    setGameStatus('won');
                  }
                }
              } else {
                // 没有锁定的数字，设置激活状态
                setActiveCell({ row, col });
              }
            }
          }}
        />
      </View>

      {/* 控制按钮行 */}
      <View style={styles.controlRow}>
        <TouchableOpacity style={styles.controlButton} onPress={() => {
          setIsNoteMode(prev => !prev);
        }}>
          <View style={styles.controlButtonContent}>
            <Text style={styles.controlIcon}>✏️</Text>
            <View style={styles.statusIndicator}>
              <Text style={[styles.statusText, isNoteMode ? styles.statusOn : styles.statusOff]}>
                {isNoteMode ? '开' : '关'}
              </Text>
            </View>
          </View>
          <Text style={styles.controlButtonText}>标记</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.controlButton} onPress={() => {
          // 自动标记：填充所有候选数
          const newBoard = board.map((row, rowIndex) =>
            row.map((cell, colIndex) => {
              if (cell.value === null) {
                const candidates = Array(9).fill(false);
                // 计算可能的候选数（简化版，实际需要更复杂的逻辑）
                for (let num = 1; num <= 9; num++) {
                  // 检查行、列、宫格是否有冲突
                  const hasConflict = row.some(c => c.value === num) ||
                    board.some(r => r[colIndex]?.value === num) ||
                    (() => {
                      const boxRow = Math.floor(rowIndex / 3) * 3;
                      const boxCol = Math.floor(colIndex / 3) * 3;
                      for (let i = 0; i < 3; i++) {
                        for (let j = 0; j < 3; j++) {
                          if (board[boxRow + i][boxCol + j].value === num) return true;
                        }
                      }
                      return false;
                    })();
                  if (!hasConflict) candidates[num - 1] = true;
                }
                return { ...cell, candidates };
              }
              return cell;
            })
          );
          setBoard(newBoard);
        }}>
          <Text style={styles.controlIcon}>🤖</Text>
          <Text style={styles.controlButtonText}>自动</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.controlButton}
          onPress={() => {
            if (stack.length > 0) {
              // 如果有stack，主动结束探索
              const lastItem = stack[stack.length - 1];
              setBoard(lastItem.board);
              setStack(stack.slice(0, -1));
            } else {
              // 进入探索界面
              setIsExploring(true);
            }
          }}
        >
          <Text style={styles.controlIcon}>🔍</Text>
          <Text style={styles.controlButtonText}>探索</Text>
        </TouchableOpacity>
      </View>

      {/* 数字按钮行 */}
      <View style={styles.numberRow}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
          <TouchableOpacity
            key={num}
            style={[styles.numberButton, lockedNum === num && styles.lockedButton]}
            onPress={() => {
              // 如果点击的是当前锁定的数字，则解除锁定
              if (lockedNum === num) {
                setLockedNum(null);
                return;
              }
              // 如果有其他数字被锁定，则切换到当前数字
              if (lockedNum !== null) {
                setLockedNum(num);
                return;
              }

              if (activeCell) {
                if (isNoteMode) {
                  // 标记模式：切换候选数
                  const newBoard = board.map((row, r) =>
                    row.map((cell, c) => {
                      if (r === activeCell.row && c === activeCell.col) {
                        const newCandidates = [...cell.candidates];
                        newCandidates[num - 1] = !newCandidates[num - 1];
                        return { ...cell, candidates: newCandidates };
                      }
                      return cell;
                    })
                  );
                  setBoard(newBoard);
                } else {
                  // 填充模式
                  // 先检查是否是正确答案（非探索模式）
                  if (stack.length === 0) {
                    const correctAnswer = solution[activeCell.row][activeCell.col];
                    if (num !== correctAnswer) {
                      setGameStatus('failed');
                      return;
                    }
                  }

                  // 检查是否有冲突（探索模式）
                  const tempBoard = board.map((row, r) =>
                    row.map((cell, c) => {
                      if (r === activeCell.row && c === activeCell.col) {
                        return { ...cell, value: num };
                      }
                      return cell;
                    })
                  );

                  const hasConflict = checkConflict(tempBoard, activeCell.row, activeCell.col);
                  if (hasConflict) {
                    if (stack.length > 0) {
                      // 探索模式：显示冲突警告
                      const conflictKey = `${activeCell.row}-${activeCell.col}`;
                      setConflictCells(new Set([conflictKey]));

                      // 2秒后清除冲突警告
                      setTimeout(() => {
                        setConflictCells(new Set());
                      }, 2000);
                      return; // 不允许填入冲突数字
                    } else {
                      // 非探索模式：游戏失败
                      setGameStatus('failed');
                      return;
                    }
                  }

                  // 没有冲突，正常填入
                  const newBoard = board.map((row, r) =>
                    row.map((cell, c) => {
                      if (r === activeCell.row && c === activeCell.col) {
                        return { ...cell, value: num, candidates: Array(9).fill(false) };
                      }
                      return cell;
                    })
                  );
                  setBoard(newBoard);

                  // 如果是探索模式，开始记录
                  if (stack.length === 0) {
                    setStack([{ board: newBoard, assumedCandidate: { row: activeCell.row, col: activeCell.col, num } }]);
                  }

                  // 检查胜利
                  const isComplete = newBoard.every(row => row.every(cell => cell.value !== null));
                  const hasNoConflicts = newBoard.every((row, r) =>
                    row.every((cell, c) => !checkConflict(newBoard, r, c))
                  );
                  if (isComplete && hasNoConflicts) {
                    setGameStatus('won');
                  }
                }
              }
            }}
            onLongPress={() => setLockedNum(lockedNum === num ? null : num)}
          >
            <Text style={styles.numberText}>{num}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* 暂停模态框 */}
      <Modal visible={isPaused} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalText}>游戏暂停</Text>
            <TouchableOpacity style={styles.modalButton} onPress={() => setIsPaused(false)}>
              <Text>恢复</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* 游戏结束模态框 */}
      <Modal visible={gameStatus === 'won' || gameStatus === 'failed'} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalText}>
              {gameStatus === 'won' ? '恭喜完成！' : '游戏失败！'}
            </Text>
            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => {
                setBoard(initializeBoard(initialPuzzle));
                setActiveCell(null);
                setLockedNum(null);
                setStack([]);
                setTimer(0);
                setGameStatus('playing');
                setConflictCells(new Set());
              }}
            >
              <Text>重新开始</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* 探索界面 */}
      <Modal visible={isExploring} transparent animationType="fade">
        <View style={styles.explorationOverlay}>
          <TouchableOpacity
            style={styles.explorationBackground}
            activeOpacity={1}
            onPress={() => {
              setIsExploring(false);
              setExploringCell(null);
            }}
          >
            {/* 使用SudokuBoard组件渲染探索界面 */}
            <View style={{
              position: 'absolute',
              left: boardContainerLayout?.x || 0,
              top: (boardContainerLayout?.y || 0) - (StatusBar.currentHeight || 44),
              width: boardContainerLayout?.width || screenWidth - 20,
              height: boardContainerLayout?.height || (screenWidth - 20),
            }}>
              <SudokuBoard
                board={board}
                isExploring={true}
                exploringCell={exploringCell}
                cellRender={(cell, row, col) => {
                  if (!cell.isFixed && cell.value === null) {
                    // 渲染探索窗口
                    return (
                      <TouchableOpacity
                        style={{
                          flex: 1,
                          backgroundColor: 'rgba(255,255,255,0.8)',
                          borderRadius: 4,
                          borderWidth: 2,
                          borderColor: '#007AFF',
                          margin: 0.5,
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                        onPress={() => setExploringCell({ row, col })}
                      />
                    );
                  }
                  // 对于固定格子和已填格子，不渲染任何内容（透明）
                  return null;
                }}
              />
            </View>
          </TouchableOpacity>

          {/* 候选数选择界面 */}
          {exploringCell && boardContainerLayout && (
            <View style={[
              styles.candidateSelector,
              {
                position: 'absolute',
                left: boardContainerLayout.x + 2 + (exploringCell.col * ((boardContainerLayout.width - 4) / 9)) - ((screenWidth - 40) / 6) + ((boardContainerLayout.width - 4) / 18), // 格子中心 - 选择器宽度的一半
                top: boardContainerLayout.y - (StatusBar.currentHeight || 44) + 2 + (exploringCell.row * ((boardContainerLayout.height - 4) / 9)) - 80, // 在格子上方
              }
            ]}>
              <View style={styles.candidateGrid}>
                {[0, 1, 2].map(row =>
                  <View key={row} style={styles.candidateRow}>
                    {[0, 1, 2].map(col => {
                      const numIndex = row * 3 + col;
                      const num = numIndex + 1;
                      const cell = board[exploringCell.row][exploringCell.col];
                      const isPossible = cell.candidates[numIndex];

                      return (
                        <TouchableOpacity
                          key={col}
                          style={[
                            styles.candidateOption,
                            !isPossible && styles.disabledCandidate
                          ]}
                          disabled={!isPossible}
                          onPress={() => {
                            if (isPossible) {
                              // 执行探索：填入选中的候选数
                              const newBoard = board.map((r, ri) =>
                                r.map((c, ci) => {
                                  if (ri === exploringCell.row && ci === exploringCell.col) {
                                    return { ...c, value: num, candidates: Array(9).fill(false) };
                                  }
                                  return c;
                                })
                              );
                              setBoard(newBoard);
                              setStack([{ board: newBoard, assumedCandidate: { row: exploringCell.row, col: exploringCell.col, num } }]);
                              setIsExploring(false);
                              setExploringCell(null);
                            }
                          }}
                        >
                          <Text style={styles.candidateOptionText}>{num}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>
            </View>
          )}
        </View>
      </Modal>
      </ThemedView>
    </View>
  );
}

// 检查冲突函数
const checkConflict = (board: Board, row: number, col: number): boolean => {
  const value = board[row][col].value;
  if (!value) return false;

  // 检查行
  for (let c = 0; c < 9; c++) {
    if (c !== col && board[row][c].value === value) return true;
  }

  // 检查列
  for (let r = 0; r < 9; r++) {
    if (r !== row && board[r][col].value === value) return true;
  }

  // 检查宫格
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const r = boxRow + i;
      const c = boxCol + j;
      if ((r !== row || c !== col) && board[r][c].value === value) return true;
    }
  }

  return false;
};

const screenWidth = Dimensions.get('window').width;

// 字体大小常量，方便调整
const FONT_SIZES = {
  timer: 24,
  cellNumber: 24, // 棋盘中数字的字体大小
  candidateNumber: 10,
  numberButton: 26, // 数字按钮的字体大小
  controlIcon: 20,
  controlText: 12,
  headerIcon: 18,
} as const;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  innerContainer: {
    flex: 1,
    paddingTop: StatusBar.currentHeight || 44, // 为status bar留出足够空间
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 20,
    paddingTop: 10, // 额外为status bar留空间
  },
  timer: {
    fontSize: FONT_SIZES.timer,
    fontWeight: 'bold',
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 15,
  },
  headerButton: {
    padding: 8,
    borderRadius: 6,
    minWidth: 40,
    alignItems: 'center',
  },
  headerIcon: {
    fontSize: FONT_SIZES.headerIcon,
  },
  button: {
    padding: 10,
    backgroundColor: '#ddd',
    borderRadius: 5,
  },
  stackContainer: {
    flexDirection: 'row',
    marginBottom: 10,
    height: 20,
    paddingHorizontal: 20,
  },
  stackItem: {
    flex: 1,
    marginHorizontal: 1,
    borderRadius: 2,
  },
  boardContainer: {
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  board: {
    backgroundColor: '#000',
    borderRadius: 8,
    padding: 2,
  },
  boxRow: {
    flexDirection: 'row',
  },
  box: {
    backgroundColor: '#fff',
    margin: 1,
    borderRadius: 4,
    width: (screenWidth - 10 - 6) / 3, // 减去padding和margin
    aspectRatio: 1,
  },
  cellRow: {
    flexDirection: 'row',
    flex: 1,
  },
  cell: {
    width: '33.333%', // 每个宫格内3x3，所以每个cell占1/3
    aspectRatio: 1,
    borderWidth: 0.5,
    borderColor: '#ccc',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  activeCell: {
    backgroundColor: '#e0f0ff',
  },
  conflictCell: {
    backgroundColor: '#ffcccc',
  },
  cellText: {
    fontSize: FONT_SIZES.cellNumber,
    fontWeight: 'bold',
  },
  fixedText: {
    color: '#000',
  },
  candidatesContainer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 1, // 极小的padding
  },
  candidateRow: {
    flexDirection: 'row',
    flex: 1,
  },
  candidateCell: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    margin: 0.5,
  },
  highlightedCandidate: {
    backgroundColor: '#007AFF',
    borderRadius: 2,
  },
  candidateText: {
    fontSize: FONT_SIZES.candidateNumber,
    color: '#666',
    textAlign: 'center',
    textAlignVertical: 'center',
  },
  highlightedCandidateText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  controlRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  controlButton: {
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    minWidth: 60,
  },
  controlButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  controlIcon: {
    fontSize: FONT_SIZES.controlIcon,
    marginBottom: 2,
  },
  statusIndicator: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  statusOn: {
    color: '#007AFF', // 蓝色表示开启
  },
  statusOff: {
    color: '#999', // 灰色表示关闭
  },
  controlButtonText: {
    fontSize: FONT_SIZES.controlText,
    color: '#333',
  },
  numberRow: {
    flexDirection: 'row',
    paddingHorizontal: 5,
    marginBottom: 20,
  },
  numberButton: {
    flex: 1,
    height: 60,
    marginHorizontal: 1,
    marginVertical: 2,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  lockedButton: {
    backgroundColor: '#ffa500',
    borderColor: '#ff8c00',
  },
  numberText: {
    fontSize: FONT_SIZES.numberButton,
    fontWeight: 'bold',
    color: '#333',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalText: {
    fontSize: 24,
    marginBottom: 20,
  },
  modalButton: {
    padding: 10,
    borderRadius: 5,
  },
  explorationOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  explorationBackground: {
    flex: 1,
    backgroundColor: 'rgba(128,128,128,0.3)',
  },
  explorationCell: {
    width: (screenWidth - 40) / 9,
    aspectRatio: 1,
  },
  explorationCellButton: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  candidateSelector: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  candidateGrid: {
    width: (screenWidth - 40) / 3,
  },
  candidateOption: {
    width: (screenWidth - 40) / 9,
    aspectRatio: 1,
    backgroundColor: '#007AFF',
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    margin: 1,
  },
  disabledCandidate: {
    backgroundColor: '#ccc',
  },
  candidateOptionText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  candidateSelectorOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  candidateSelectorBackground: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  candidateSelectorTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
    textAlign: 'center',
  },
  cancelButton: {
    marginTop: 15,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#666',
    borderRadius: 8,
  },
  cancelButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
