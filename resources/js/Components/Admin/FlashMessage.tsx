import { PageProps } from '@/types';

export default function FlashMessage({ flash }: Pick<PageProps, 'flash'>) {
    return flash?.success ? (
        <div role="status" className="mb-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {flash.success}
        </div>
    ) : null;
}
