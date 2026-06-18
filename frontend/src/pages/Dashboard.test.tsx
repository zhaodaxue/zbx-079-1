import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Dashboard from '@/pages/Dashboard';
import { createFoodItem } from '@/test/mocks/factories';
import { setMockInventory, setMockRecords, getMockInventory } from '@/test/mocks/handlers';
import { renderWithRouter, setNarrowViewport } from '@/test/utils';
import type { FoodItem } from '@/types';

function setNumberInputValue(input: HTMLInputElement, value: string) {
  fireEvent.change(input, { target: { value } });
}

function basicItems(): FoodItem[] {
  return [
    createFoodItem({ id: 101, name: '酸奶 200g', alertLevel: 'urgent', quantity: 5, daysRemaining: 2 }),
    createFoodItem({ id: 102, name: '鲜牛奶 1L', alertLevel: 'warning', quantity: 10, daysRemaining: 5 }),
    createFoodItem({ id: 103, name: '全麦面包', alertLevel: 'warning', quantity: 20, daysRemaining: 6 }),
    createFoodItem({ id: 104, name: '大米 5kg', alertLevel: 'normal', quantity: 30, daysRemaining: 60 }),
  ];
}

beforeEach(() => {
  setMockInventory(basicItems());
  setMockRecords([]);
});

function getStats(): { warning: number; urgent: number; expired: number; normal: number } {
  const cards = screen
    .getAllByText(/(已过期|紧急 \(3天内\)|临期预警 \(7天内\)|正常)/)
    .map((labelEl) => {
      const label = labelEl.textContent || '';
      const card = labelEl.closest('div')?.parentElement?.parentElement as HTMLElement | null;
      const valueEl = card?.querySelector('p.text-3xl, p.text-4xl');
      const value = valueEl ? Number(valueEl.textContent) : 0;
      return { label, value };
    });
  const pick = (re: RegExp) => cards.find((c) => re.test(c.label))?.value ?? 0;
  return {
    warning: pick(/临期预警/),
    urgent: pick(/紧急/),
    expired: pick(/已过期/),
    normal: pick(/^正常$/),
  };
}

function findRowByName(name: string | RegExp): HTMLElement {
  const rows = screen.getAllByRole('row');
  const row = rows.find((r) =>
    typeof name === 'string' ? r.textContent?.includes(name) : name.test(r.textContent || ''),
  );
  if (!row) throw new Error(`找不到包含「${String(name)}」的行`);
  return row;
}

function first<T>(arr: T[] | null | undefined): T {
  if (!arr || arr.length === 0) throw new Error('数组为空');
  return arr[0];
}

describe('Dashboard · 临期发放工作台（页面级集成测试）', () => {
  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }),
    });
  });

  it('场景1：部分发放 → 清单保留该行，预警卡片不变，详情侧滑数量同步', async () => {
    renderWithRouter(<Dashboard />);

    await waitFor(() => {
      expect(findRowByName('鲜牛奶 1L')).toBeTruthy();
    });

    expect(getStats().warning).toBe(2);
    expect(getStats().urgent).toBe(1);

    const milkRow = findRowByName('鲜牛奶 1L');
    const issueBtn = within(milkRow)
      .getAllByRole('button')
      .find((b) => /发放|发/.test(b.textContent || ''));
    expect(issueBtn).toBeTruthy();
    await userEvent.click(issueBtn!);

    await waitFor(() => {
      expect(screen.getAllByRole('spinbutton', { name: /领取数量/ }).length).toBeGreaterThan(0);
    });

    const qtyInput = first(screen.getAllByRole('spinbutton', { name: /领取数量/ }));
    const nameInput = first(screen.getAllByRole('textbox', { name: /志愿者姓名/ }));
    const submitBtn = first(screen.getAllByRole('button', { name: /确认发放/ }));

    setNumberInputValue(qtyInput as HTMLInputElement, '4');
    fireEvent.change(nameInput, { target: { value: '张三' } });
    await userEvent.click(submitBtn);

    await waitFor(() => {
      const freshRow = findRowByName('鲜牛奶 1L');
      expect(freshRow.textContent).toContain('6');
    });

    expect(findRowByName('鲜牛奶 1L')).toBeTruthy();
    const milkRowAfter = findRowByName('鲜牛奶 1L');
    expect(milkRowAfter.textContent).toContain('6');

    expect(getStats().warning).toBe(2);

    const detailBtn = within(milkRowAfter)
      .getAllByRole('button')
      .find((b) => /详情/.test(b.textContent || ''));
    expect(detailBtn).toBeTruthy();
    await userEvent.click(detailBtn!);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getAllByText(/鲜牛奶 1L/).length).toBeGreaterThan(0);
    expect(within(dialog).getByText(/剩余 6/)).toBeInTheDocument();
  });

  it('场景2：整单归档 → 行从清单移除，对应预警卡片 -1', async () => {
    renderWithRouter(<Dashboard />);

    await waitFor(() => expect(findRowByName('酸奶 200g')).toBeTruthy());
    expect(getStats().urgent).toBe(1);

    const yogurtRow = findRowByName('酸奶 200g');
    const issueBtn = within(yogurtRow)
      .getAllByRole('button')
      .find((b) => /发放|发/.test(b.textContent || ''));
    expect(issueBtn).toBeTruthy();
    await userEvent.click(issueBtn!);

    await waitFor(() => {
      expect(screen.getAllByRole('spinbutton', { name: /领取数量/ }).length).toBeGreaterThan(0);
    });

    const qtyInput = first(screen.getAllByRole('spinbutton', { name: /领取数量/ }));
    const nameInput = first(screen.getAllByRole('textbox', { name: /志愿者姓名/ }));
    const submitBtn = first(screen.getAllByRole('button', { name: /确认发放/ }));

    setNumberInputValue(qtyInput as HTMLInputElement, '5');
    fireEvent.change(nameInput, { target: { value: '李四' } });
    await userEvent.click(submitBtn);

    await waitFor(() => {
      const hasYogurt = screen
        .getAllByRole('row')
        .some((r) => r.textContent?.includes('酸奶 200g'));
      expect(hasYogurt).toBe(false);
    });

    expect(getStats().urgent).toBe(0);
    const stored = getMockInventory().find((i) => i.id === 101);
    expect(stored?.isArchived).toBe(true);
    expect(stored?.quantity).toBe(0);
  });

  it('场景3：假空态防护 → 当前页10条发完但仍有临期数据时不出现空态，自动拉取下一页', async () => {
    const page1: FoodItem[] = Array.from({ length: 10 }, (_, i) =>
      createFoodItem({
        id: 200 + i,
        name: `过期品-${String(i + 1).padStart(2, '0')}`,
        alertLevel: 'expired',
        quantity: 1,
        daysRemaining: -1 - i,
      }),
    );
    const page2: FoodItem[] = Array.from({ length: 3 }, (_, i) =>
      createFoodItem({
        id: 300 + i,
        name: `紧急品-${String(i + 1).padStart(2, '0')}`,
        alertLevel: 'urgent',
        quantity: 2,
        daysRemaining: 2,
      }),
    );
    const normalItem = createFoodItem({
      id: 999,
      name: '正常大米',
      alertLevel: 'normal',
      quantity: 50,
      daysRemaining: 30,
    });

    setMockInventory([...page1, ...page2, normalItem]);
    setMockRecords([]);

    renderWithRouter(<Dashboard />);

    await waitFor(() => {
      expect(findRowByName('过期品-01')).toBeTruthy();
    });
    const hasPage2InRows = screen
      .getAllByRole('row')
      .some((r) => r.textContent?.includes('紧急品-01'));
    expect(hasPage2InRows).toBe(false);

    for (let i = 0; i < 10; i++) {
      const name = `过期品-${String(i + 1).padStart(2, '0')}`;
      await waitFor(() => {
        expect(findRowByName(name)).toBeTruthy();
      });
      const row = findRowByName(name);
      const btns = within(row).getAllByRole('button');
      const issue = btns.find((b) => /发放|发/.test(b.textContent || ''));
      if (!issue) continue;
      await userEvent.click(issue);
      await waitFor(() => {
        const expandedRow = row.nextElementSibling as HTMLElement | null;
        expect(expandedRow).not.toBeNull();
        expect(within(expandedRow!).getAllByRole('spinbutton', { name: /领取数量/ }).length).toBeGreaterThan(0);
      });
      const expandedRow = row.nextElementSibling as HTMLElement;
      const qtyInput = first(within(expandedRow).getAllByRole('spinbutton', { name: /领取数量/ })) as HTMLInputElement;
      const nameInput = first(within(expandedRow).getAllByRole('textbox', { name: /志愿者姓名/ })) as HTMLInputElement;
      const submitBtn = first(within(expandedRow).getAllByRole('button', { name: /确认发放/ }));
      setNumberInputValue(qtyInput, '1');
      fireEvent.change(nameInput, { target: { value: `志愿者${i}` } });
      expect(qtyInput.value).toBe('1');
      expect(nameInput.value).toBe(`志愿者${i}`);
      expect(submitBtn).not.toBeDisabled();
      await userEvent.click(submitBtn);
      await waitFor(
        () => {
          const hasRow = screen
            .getAllByRole('row')
            .some((r) => r.textContent?.includes(name));
          expect(hasRow).toBe(false);
        },
        { timeout: 5000 },
      );
    }

    await waitFor(
      () => {
        const hasPage2 = screen
          .getAllByRole('row')
          .some((r) => r.textContent?.includes('紧急品-01'));
        expect(hasPage2).toBe(true);
      },
      { timeout: 5000 },
    );

    const rows = screen.getAllByRole('row').map((r) => r.textContent || '');
    expect(rows.some((t) => t.includes('暂无临期或过期食品'))).toBe(false);
    expect(rows.some((t) => t.includes('紧急品-02'))).toBe(true);
    expect(rows.some((t) => t.includes('紧急品-03'))).toBe(true);
  }, 30000);

  it('场景4：窄屏发放路径 → 点击发放打开底部抽屉，提交成功后抽屉关闭、数据同步', async () => {
    const reset = setNarrowViewport();

    renderWithRouter(<Dashboard />);
    await waitFor(() => expect(findRowByName('鲜牛奶 1L')).toBeTruthy());

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const milkRow = findRowByName('鲜牛奶 1L');
    const issueBtn = within(milkRow).getByRole('button', { name: /发放/ });
    await userEvent.click(issueBtn);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    const drawer = screen.getByRole('dialog');
    expect(within(drawer).getByText(/发放 · 鲜牛奶 1L/)).toBeInTheDocument();

    const qtyInput = first(within(drawer).getAllByRole('spinbutton', { name: /领取数量/ }));
    const nameInput = first(within(drawer).getAllByRole('textbox', { name: /志愿者姓名/ }));
    const submitBtn = first(within(drawer).getAllByRole('button', { name: /确认发放/ }));

    setNumberInputValue(qtyInput as HTMLInputElement, '3');
    fireEvent.change(nameInput, { target: { value: '王五' } });
    await userEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    const milkRowAfter = findRowByName(/鲜牛奶 1L/);
    expect(milkRowAfter.textContent).toMatch(/7/);

    reset();
  });
});
