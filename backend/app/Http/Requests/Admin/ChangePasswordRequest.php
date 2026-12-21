<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class ChangePasswordRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'current_password' => ['required', 'string', 'max:255'],
            'password' => ['required', 'string', 'min:'.config('admin.password_min_length'), 'max:255', 'different:current_password'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'current_password.required' => __('admin.fields.password_required'),
            'password.required' => __('admin.fields.password_required'),
            'password.min' => __('admin.fields.new_password_min'),
            'password.different' => __('admin.fields.new_password_different'),
        ];
    }
}
