from django.urls import path
from .views import ( CategoryListCreateView, CourseListCreateView, CourseDetailView, CourseApprovalView,  ModuleListCreateView, ModuleDetailView, LectureListCreateView, LectureDetailView, LectureMediaAccessView,
    ProtectedLectureMediaView, CourseReviewListCreateView, CourseReviewDetailView)






urlpatterns = [

    path('categories/',CategoryListCreateView.as_view(),name='category-list-create'),

    # Course URLs
    path('',CourseListCreateView.as_view(),name='course-list-create'),
    path('<uuid:pk>/', CourseDetailView.as_view(), name='course-detail'),
    path('<uuid:pk>/approve/',CourseApprovalView.as_view(),name='course-approval'),
    
    # Module URLs
    path('<uuid:course_id>/modules/',ModuleListCreateView.as_view(),name='module-list-create'),
    path('modules/<uuid:pk>/',ModuleDetailView.as_view(),name='module-detail'),


    # Lecture URLs
    path('modules/<uuid:module_id>/lectures/', LectureListCreateView.as_view(), name='lecture-list-create'),
    path('lectures/<uuid:pk>/', LectureDetailView.as_view(), name='lecture-detail'),


     # Protected lecture media URLs
    path('lectures/<uuid:lecture_id>/media-access/', LectureMediaAccessView.as_view(), name='lecture-media-access'),

    path('lectures/<uuid:lecture_id>/video/', ProtectedLectureMediaView.as_view(),{'media_type': 'video'}, name='lecture-video'),

    path('lectures/<uuid:lecture_id>/pdf/', ProtectedLectureMediaView.as_view(), {'media_type': 'pdf'}, name='lecture-pdf'),



    # Course Review URLs
    path('<uuid:course_id>/reviews/', CourseReviewListCreateView.as_view(), name='course-review-list-create'),
    path('reviews/<uuid:pk>/', CourseReviewDetailView.as_view(), name='course-review-detail'),
    
]



