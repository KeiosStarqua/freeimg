# apps/indexer/

## Purpose

Discovery indexer daemon cho Freeimg Social Protocol v1: đọc global public feed (mặc định 2 ngày gần nhất, cấu hình `feedDays`/`--feed-days`) và `latest` discovery index từ các source publisher/identity, verify post public active, tính vote tally/comment count/view count, rồi publish signed discovery states (`latest`, `trending`, `top`, `tag`, `search`, bucket `top/popular` rank theo view) dưới publisher key riêng.

## Ownership

- `src/index.ts`: `indexerClient` (FreenetSocialTransport + social/view wasm), `runIndexerOnce`/`Indexer` (collect from public feed + sources, verify, tally, rank, publish), CLI (`--peer-port`, `--key-file`, `--source`, `--feed-days`, `--config`, `--interval`, `--max-posts`, `--no-tallies`, `--help`), key file mode 0600, loop + SIGTERM/SIGINT graceful close.
- `package.json`: workspace package `@freeimg/indexer`, bin `freeimg-indexer`, scripts `start`/`test`.

## Local Contracts

- Chỉ dùng `@freeimg/protocol` + Node stdlib; không sửa Rust/wasm/contract, không thêm dependency.
- Global public feed được đọc theo `publicFeedDay(now - i*day)` + 4 shard `00..03` (`publicFeedShards`), gộp LWW bằng `mergePublicFeedRecords` (bỏ tombstone `deleted:true`). Sources (nếu có) là publisher/identity pubkey 64 hex; đọc `paramsFor.discovery('latest', source, 'all', '00')`. Có thể chạy chỉ với public feed, không cần `--source`.
- Chỉ publish post `status:"active"` + `visibility:"public"`; skip entry missing/deleted/unlisted. Lỗi source/post/tally/bucket ghi vào `errors` (field `stage`) và không abort cả run.
- Score: `latest` chọn/sort theo `createdAt` desc; `trending`/`tag`/`search` dùng `trendingScoreMilli(up, down, comments, ageHours)`, `ageHours = max(0, now - createdAt) / 3_600_000`; `top` = `max(0, up - down + 0.5 * comments) * 1000` (integer). Comments đếm record active (không `deleted`) trên page `epoch:0, shard:"00", segment:"00001".."00003"`, dedupe LWW theo author/commentId.
- Entries build qua `discoveryEntryFromPost(post, score, post.items[0]?.reference)`; schema tự sort entries theo `authorId/postId` nên ranking chỉ dùng để chọn/trim `maxPosts` (default 200, clamp 1..1024). Bucket rỗng không publish; state entries y hệt existing thì không bump revision.
- View count: đọc `social.readViewCount(postRef)` (16 shard `00..0f` × segment) khi `computeTallies`; lỗi ghi `errors` stage `views`. Publish thêm bucket `top/popular` (chỉ post có views > 0), sort theo views, `scoreEstimate = views * 1000`.
- `TOO_LARGE`: giảm nửa số entries và thử lại; lỗi bucket khác ghi `errors`, không crash run.
- CLI: `--key-file` đọc JSON `{seed}` hoặc raw 64-hex, tạo mới mode 0600 nếu thiếu; `--config` JSON `{sources, tags, intervalSeconds, maxPosts, computeTallies, publisherKey}`; `--source` repeatable. Không bao giờ in seed. Stdout chỉ in summary JSON `{publisher, sources, posts, published, errors}`. Lỗi config/key exit non-zero. `intervalSeconds` 0/omitted chạy một lần; loop dừng graceful khi SIGTERM/SIGINT.
- Entrypoint guard `isMainModule()`: import module không chạy CLI.

## Work Guidance

- Package mới cần workspace link: `pnpm install` (main agent cập nhật lockfile) hoặc symlink `apps/indexer/node_modules/@freeimg/protocol -> ../../../../packages/protocol`.
- Test nằm ở `tests/indexer/indexer.test.ts` (đã nằm trong `pnpm test`); lockfile đã có workspace importer `apps/indexer`.

## Verification

- `node --test tests/indexer/indexer.test.ts`; `node apps/indexer/src/index.ts --help`.

## Child DOX Index

Không có child doc.
