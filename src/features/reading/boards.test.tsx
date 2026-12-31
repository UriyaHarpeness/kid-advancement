import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { spot } from '../../content/gamesPack';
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

    fireEvent.pointerDown(scene, { clientX: 10, clientY: 10 });
    expect(onTouch).toHaveBeenCalled();
    const dark = scene.querySelector('.spotlight-dark') as HTMLElement;
    expect(dark.style.background).toContain('radial-gradient');
  });
});
