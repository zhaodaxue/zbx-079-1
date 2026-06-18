import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PickupForm from '@/components/PickupForm';
import { createFoodItem } from '@/test/mocks/factories';
import { renderWithRouter } from '@/test/utils';

function setNumberInputValue(input: HTMLInputElement, value: string) {
  fireEvent.change(input, { target: { value } });
}

describe('PickupForm 组件（表单校验与提交流程）', () => {
  const onSubmit = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    onSubmit.mockClear();
  });

  it('拦截志愿者姓名为空的提交', async () => {
    const item = createFoodItem({ name: '测试牛奶', alertLevel: 'warning', quantity: 10 });
    renderWithRouter(<PickupForm item={item} onSubmit={onSubmit} showItemInfo={false} />);

    const qtyInput = screen.getByRole('spinbutton', { name: /领取数量/ });
    setNumberInputValue(qtyInput as HTMLInputElement, '3');

    const submitBtn = screen.getByRole('button', { name: /确认发放/ });
    await userEvent.click(submitBtn);

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/请输入志愿者姓名/)).toBeInTheDocument();
  });

  it('拦截领取数量为 0 的提交', async () => {
    const item = createFoodItem({ name: '测试牛奶', alertLevel: 'warning', quantity: 10 });
    renderWithRouter(<PickupForm item={item} onSubmit={onSubmit} showItemInfo={false} />);

    const qtyInput = screen.getByRole('spinbutton', { name: /领取数量/ });
    setNumberInputValue(qtyInput as HTMLInputElement, '0');
    fireEvent.change(screen.getByRole('textbox', { name: /志愿者姓名/ }), {
      target: { value: '张三' },
    });

    const submitBtn = screen.getByRole('button', { name: /确认发放/ });
    await userEvent.click(submitBtn);

    expect(onSubmit).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(
        screen.getByText((t) => /领取数量必须大于 0/.test(t) || /不能超过剩余数量/.test(t)),
      ).toBeInTheDocument();
    });
  });

  it('拦截领取数量超过剩余数量的提交', async () => {
    const item = createFoodItem({ name: '测试牛奶', alertLevel: 'warning', quantity: 3 });
    renderWithRouter(<PickupForm item={item} onSubmit={onSubmit} showItemInfo={false} />);

    const qtyInput = screen.getByRole('spinbutton', { name: /领取数量/ });
    setNumberInputValue(qtyInput as HTMLInputElement, '10');
    fireEvent.change(screen.getByRole('textbox', { name: /志愿者姓名/ }), {
      target: { value: '李四' },
    });

    const submitBtn = screen.getByRole('button', { name: /确认发放/ });
    await userEvent.click(submitBtn);

    expect(onSubmit).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(
        screen.getByText((t) => t.includes('不能超过剩余数量')),
      ).toBeInTheDocument();
    });
  });

  it('合法提交时调用 onSubmit 并展示成功反馈', async () => {
    const item = createFoodItem({ name: '测试牛奶', alertLevel: 'warning', quantity: 10 });
    renderWithRouter(<PickupForm item={item} onSubmit={onSubmit} showItemInfo={false} />);

    setNumberInputValue(
      screen.getByRole('spinbutton', { name: /领取数量/ }) as HTMLInputElement,
      '4',
    );
    fireEvent.change(screen.getByRole('textbox', { name: /志愿者姓名/ }), {
      target: { value: '王五' },
    });

    await userEvent.click(screen.getByRole('button', { name: /确认发放/ }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({ quantity: 4, volunteerName: '王五' });
    });
    expect(screen.getByText(/发放成功/)).toBeInTheDocument();
  });

  it('接口报错时展示错误信息且不破坏已有表单状态', async () => {
    const failingSubmit = vi.fn().mockRejectedValue(new Error('网络异常'));
    const item = createFoodItem({ name: '测试牛奶', alertLevel: 'warning', quantity: 10 });
    renderWithRouter(<PickupForm item={item} onSubmit={failingSubmit} showItemInfo={false} />);

    setNumberInputValue(
      screen.getByRole('spinbutton', { name: /领取数量/ }) as HTMLInputElement,
      '2',
    );
    fireEvent.change(screen.getByRole('textbox', { name: /志愿者姓名/ }), {
      target: { value: '赵六' },
    });

    await userEvent.click(screen.getByRole('button', { name: /确认发放/ }));

    await waitFor(() => {
      expect(screen.getByText(/网络异常/)).toBeInTheDocument();
    });

    const qtyInput = screen.getByRole('spinbutton', { name: /领取数量/ }) as HTMLInputElement;
    const nameInput = screen.getByRole('textbox', { name: /志愿者姓名/ }) as HTMLInputElement;
    expect(qtyInput.value).toBe('2');
    expect(nameInput.value).toBe('赵六');
  });
});
