// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import useRejoindre from '@/hooks/salon/useRejoindre.js';
import { rejoindreSalon } from '@/services/serveur/salon.js';

vi.mock('@/services/serveur/salon.js', () => ({ rejoindreSalon: vi.fn() }));

afterEach(() => {
  cleanup();
  rejoindreSalon.mockReset();
});

function saisirCode(texte) {
  const { result } = renderHook(() => useRejoindre());
  act(() => result.current.changer(texte));
  return result;
}

test('la demande devient disponible après six caractères valides', () => {
  const resultat = saisirCode('abc23!');
  expect(resultat.current.pret).toBe(false);

  act(() => resultat.current.changer('abc234'));

  expect(resultat.current.pret).toBe(true);
  expect(rejoindreSalon).not.toHaveBeenCalled();
});

test('le code nettoyé est envoyé une seule fois et le bouton reste désactivé pendant la recherche', async () => {
  const resultat = saisirCode(' kz-4p7q ');
  let terminer;
  rejoindreSalon.mockReturnValueOnce(new Promise((resolve) => { terminer = resolve; }));

  let demande;
  act(() => { demande = resultat.current.rejoindre(); });

  expect(rejoindreSalon).toHaveBeenCalledExactlyOnceWith('KZ4P7Q');
  expect(resultat.current.pret).toBe(false);
  expect(resultat.current.message).toContain('KZ4P7Q');

  await act(async () => {
    terminer();
    await demande;
  });
  expect(resultat.current.pret).toBe(true);
  expect(resultat.current.message).toBeNull();
});

test('après un refus le message est affiché et une nouvelle tentative est possible', async () => {
  const resultat = saisirCode('ABC234');
  rejoindreSalon.mockRejectedValueOnce(new Error('Salon complet'));

  await act(async () => { await resultat.current.rejoindre(); });

  expect(resultat.current.message).toBe('Salon complet');
  expect(resultat.current.pret).toBe(true);
});
