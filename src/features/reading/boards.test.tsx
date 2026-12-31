import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { spot } from '../../content/gamesPack';
import { missingLetter } from '../../content/missingLetterPack';
import { BOARDS } from './boards';

describe('spotlight board', () => {
  it('hides a picture in the dark and moves the beam with the pointer', () => {
    const item = spot('t_spot', 'easy', 'pizza', 'הַפָּנָס מֵאִיר.', ['פִּיצָה', 'גֶּזֶר'], 'הַפִּיצָה.');
    const onTouch = vi.fn();
    render(
      <BOARDS.spotlight.Board
        item={item}
        options={item.options}
        ready
        solved={false}
        stepsDone={[]}
        wrongClicks={[]}
        textStyle={{}}
        fill={(t) => t}
        onAnswer={vi.fn()}
        onTouch={onTouch}
      />,
    );

    const scene = screen.getByRole('img', { name: 'סְצֵנָה חֲשֵׁכָה עִם פָּנָס' });
    expect(scene.querySelector('svg')).not.toBeNull();
    expect(screen.getByText('פִּיצָה')).toBeTruthy();

    const place = scene.querySelector('.spotlight-find') as HTMLElement;
    const beam = (scene.querySelector('.spotlight-dark') as HTMLElement).style.background;
    expect(beam).toContain(`${100 - parseInt(place.style.left)}% ${100 - parseInt(place.style.top)}%`);

    fireEvent.pointerDown(scene, { clientX: 10, clientY: 10 });
    expect(onTouch).toHaveBeenCalled();
    const dark = scene.querySelector('.spotlight-dark') as HTMLElement;
    expect(dark.style.background).toContain('radial-gradient');
  });
});

describe('missing letter board', () => {
  it('shows the word with an empty slot and fills it when solved', () => {
    const item = missingLetter('t_ml', 'easy', 'פִּי', 'ה', ['צָ', 'מָ', 'לָ'], 'פִּיצָה.', { picture: 'pizza' });
    const props = {
      item,
      options: item.options,
      ready: true,
      solved: false,
      stepsDone: [],
      wrongClicks: [],
      textStyle: {},
      fill: (t: string) => t,
      onAnswer: vi.fn(),
      onTouch: vi.fn(),
    };
    const { rerender } = render(<BOARDS.missing_letter.Board {...props} />);
    expect(document.querySelector('.missing-slot')?.textContent).toBe('');
    expect(screen.getByRole('button', { name: 'צָ' })).toBeTruthy();

    rerender(<BOARDS.missing_letter.Board {...props} solved />);
    expect(document.querySelector('.missing-slot')?.textContent).toBe('צָ');
  });
});
