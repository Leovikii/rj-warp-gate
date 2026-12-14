import { describe, expect, it } from 'vitest';
import { parseRjCode } from '../../src/domain/rj-code';
import { formatFileSize } from '../../src/domain/file-size';
import { mergeDlsiteApi1, parseDlsiteApi2Payload } from '../../src/providers/dlsite/parser';

describe('DLsite parser', () => {
  it('normalizes a work summary', () => {
    const summary = parseDlsiteApi2Payload([{
      work_name: 'Work',
      image_main: { url: '//img.example/work.jpg' },
      maker_name: 'Circle',
      dl_count: 42,
      rate_average_2dp: '4.5',
      rate_count: 10,
      age_category: 3,
      work_type: 'SOU',
      contents_file_size: 1048576,
      regist_date: '2026-07-25 00:00:00',
      creaters: { voice_by: [{ name: 'Actor' }] },
      genres: [{ name: 'ASMR' }],
    }], parseRjCode('RJ123456')!);
    expect(summary).toMatchObject({
      title: 'Work', imageUrl: 'https://img.example/work.jpg', circle: 'Circle',
      sales: 42, ratingAverage: 4.5, ageRating: 'R18', workTypeId: 0,
      voiceActors: ['Actor'], genres: ['ASMR'], releaseDate: '2026-07-25',
    });
    expect(formatFileSize(summary.fileSize)).toBe('1MB');
  });
});

it.each([null, undefined, '', '  ', false, true, {}])('merges missing numbers (%j) and preserves zero', (value) => {
  const work = parseDlsiteApi2Payload({
    work_name: 'Test', dl_count: 0, rate_average_2dp: value, contents_file_size: value,
  }, parseRjCode('RJ123456')!);
  expect(work.fileSize).toBeNull();
  expect(mergeDlsiteApi1(work, { dl_count: 4, rate_average_2dp: '4.7', contents_file_size: 128 }))
    .toMatchObject({ sales: 0, ratingAverage: 4.7, fileSize: 128 });
});
