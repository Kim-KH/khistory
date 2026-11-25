import { TouchableOpacity, StyleSheet } from 'react-native';
import AppText from './AppText';
import { getReview } from '../content/reviewRegistry';

export default function ReviewQuizCard({ reviewId, navigation }) {
  const review = getReview(reviewId);
  if (!review?.questions.length) return null;
  return (
    <TouchableOpacity accessibilityRole="button" style={s.card} activeOpacity={0.8}
      onPress={() => navigation.push('Quiz', { mode: 'review', reviewId })}>
      <AppText style={s.title}>{review.title} 확인 문제 · {review.questions.length}문제 →</AppText>
      <AppText style={s.description}>배운 내용 확인하기 · 정답 해설 · 시간 제한 없음</AppText>
    </TouchableOpacity>
  );
}
const s = StyleSheet.create({
  card: { backgroundColor: '#4a7c59', borderRadius: 14, padding: 18, marginBottom: 18 },
  title: { color: '#fff8ee', fontSize: 17, fontWeight: '700' },
  description: { color: '#fff8ee', fontSize: 13, marginTop: 6, lineHeight: 20 },
});
