from django import forms


class SearchForm(forms.Form):
    q = forms.CharField(
        required=False,
        max_length=120,
        widget=forms.TextInput(attrs={'placeholder': 'Buscar...', 'class': 'input-gradient'}),
    )


class MovementFilterForm(forms.Form):
    q = forms.CharField(required=False, max_length=120)
    tipo = forms.ChoiceField(required=False, choices=[])

    def __init__(self, *args, tipo_choices=None, **kwargs):
        super().__init__(*args, **kwargs)
        choices = [('', 'Todos los tipos')]
        if tipo_choices:
            choices += [(str(t[0]), t[1]) for t in tipo_choices]
        self.fields['tipo'].choices = choices


class ReportDaysForm(forms.Form):
    days = forms.IntegerField(
        min_value=1,
        max_value=365,
        initial=30,
        widget=forms.NumberInput(attrs={'class': 'input-gradient'}),
    )
