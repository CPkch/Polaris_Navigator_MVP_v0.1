// 앱이 쓰는 종목 목록(서비스 줄 L04). 빌드 때 @stock-list 별칭(vite.config.ts)이 가리키는 파일을 넣는다:
// 기본 src/data/stocks.json(임시 표본), 바꿔 끼우려면 STOCK_LIST=경로 로 빌드 · 개발 서버를 띄운다. check-data.mjs가 같은 파일을 검사한다.
import raw from '@stock-list'
import { choicesFromList, parseStockList, type StockList } from './stocks'

const parsed = parseStockList(raw)

export const stockList: StockList = parsed.ok ? parsed.list : { note: '', stocks: [] }
export const stockChoices = choicesFromList(stockList)
