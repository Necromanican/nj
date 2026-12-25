$('.code8-btn-open').on('click', function(e) {
    e.stopPropagation();


 $(".tpscroll").scrollTop(0);
   savedScrollPosition = $(window).scrollTop();
    $('body').addClass('bdfixed').css({
        top: -savedScrollPosition + 'px'
    });

});