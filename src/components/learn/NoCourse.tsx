import { Btn, Empty } from "@/components/kit";
import { Route } from "lucide-react";

export function NoCourse() {
  return (
    <Empty icon={Route} mood="chao" title="Chọn một tuyến để bắt đầu" action={<Btn href="/start/language">Chọn khóa học</Btn>}>
      Bạn chưa vào khóa nào. Chọn tiếng Anh hoặc tiếng Trung, mất khoảng một phút.
    </Empty>
  );
}
