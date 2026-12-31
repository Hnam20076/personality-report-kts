import assert from "node:assert/strict";
import test from "node:test";
import { auditAndCleanProse, computeMaxSimilarity } from "../src/lib/humanizer";

test("auditAndCleanProse phát hiện dấu hiệu văn phong AI và dọn dấu nối em-dash", () => {
  const aiSample =
    "Dưới đây là bài báo cáo của bạn.\n\n## Mở đầu\nHãy cùng khám phá mạch số — đây không chỉ là bài tập mà còn là bức tranh toàn cảnh.\n\nHy vọng bài viết này hữu ích!";

  const result = auditAndCleanProse(aiSample);

  assert.ok(result.tellsFound.length >= 3);
  assert.ok(!result.cleanedText.includes("Dưới đây là"));
  assert.ok(!result.cleanedText.includes("Hy vọng bài viết này hữu ích"));
  assert.ok(!result.cleanedText.includes(" — "));
  assert.deepEqual(result.headings, ["Mở đầu"]);
});

test("computeMaxSimilarity phân biệt rõ hai văn bản giống nhau và khác nhau", () => {
  const docA =
    "Mạch đếm lên Mod 15 dùng bốn Flip Flop tác động cạnh lên và cổng AND bốn ngõ vào nối vào chân CLR mức cao để xóa mạch về không.";
  const docB =
    "Trong dây chuyền đóng gói công nghiệp, cảm biến quang gửi xung nhịp cho bộ đếm thập phân ghép tầng hiển thị trực tiếp lên LED bảy đoạn.";

  const sameScore = computeMaxSimilarity(docA, [docA]);
  const diffScore = computeMaxSimilarity(docA, [docB]);

  assert.equal(sameScore, 1);
  assert.ok(diffScore < 0.1, `Kỳ vọng độ tương đồng < 0.1 nhưng nhận được ${diffScore}`);
});
