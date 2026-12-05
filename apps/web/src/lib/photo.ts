/**
 * 사진을 서버로 보낼 수 있는 모양으로 바꾼다.
 *
 * 100칸 계산(종이 채점)과 Book Talk(공책 글 옮기기)이 함께 쓴다. 둘 다 아이가
 * **종이에 쓴 것을 사진으로 찍어 올리는** 일이라 같은 손질이 필요하다.
 */

/** 사진 파일을 base64 로. data: 접두어는 뗀다. */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('사진을 여는 데 실패했어요.'));
    reader.onload = () => {
      const result = String(reader.result);
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.readAsDataURL(file);
  });
}
